import { and, asc, count, eq, ilike, inArray, isNull, ne, or } from "drizzle-orm";

import type { RunInContext, Transaction } from "@/db/context";
import { isUniqueViolation } from "@/db/errors";
import { accounts, memberModulePermissions, sessions, tenantMembers, tenants, users } from "@/db/schema";

import type { Actor, NewUserRecord, UserAdminRepository } from "../domain/ports";
import type { ManagedUser, MemberRole, Membership, TenantOption } from "../domain/user";

const CREDENTIAL_PROVIDER = "credential";
const ROLE_ORDER: Record<MemberRole, number> = { owner: 0, admin: 1, editor: 2 };

/** Escapa curingas do LIKE para buscar o texto digitado literalmente. */
const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;

export class DrizzleUserAdminRepository implements UserAdminRepository {
  constructor(private readonly run: RunInContext) {}

  /** Modo plataforma com o ator registrado (auditoria). */
  private platform<T>(actor: Actor, work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.run({ platform: true, userId: actor.userId }, work);
  }

  list(actor: Actor, search: string | null): Promise<ManagedUser[]> {
    return this.platform(actor, async (tx) => {
      const filter = search ? or(ilike(users.name, likePattern(search)), ilike(users.email, likePattern(search))) : undefined;
      const rows = await tx.select(USER_COLUMNS).from(users).where(filter).orderBy(asc(users.name));
      return withMemberships(tx, rows);
    });
  }

  find(actor: Actor, userId: string): Promise<ManagedUser | null> {
    return this.platform(actor, async (tx) => {
      const rows = await tx.select(USER_COLUMNS).from(users).where(eq(users.id, userId)).limit(1);
      const [user] = await withMemberships(tx, rows);
      return user ?? null;
    });
  }

  emailTaken(actor: Actor, email: string, exceptUserId?: string): Promise<boolean> {
    return this.platform(actor, async (tx) => {
      const conditions = [eq(users.email, email)];
      if (exceptUserId) conditions.push(ne(users.id, exceptUserId));
      const rows = await tx.select({ id: users.id }).from(users).where(and(...conditions)).limit(1);
      return rows.length > 0;
    });
  }

  create(actor: Actor, record: NewUserRecord): Promise<string> {
    return this.platform(actor, async (tx) => {
      const [row] = await tx
        .insert(users)
        .values({ name: record.name, email: record.email, emailVerified: true, isSuperAdmin: record.isSuperAdmin })
        .returning({ id: users.id });
      await tx.insert(accounts).values({
        userId: row.id,
        accountId: row.id,
        providerId: CREDENTIAL_PROVIDER,
        password: record.passwordHash,
      });
      if (record.membership) {
        await tx.insert(tenantMembers).values({ tenantId: record.membership.tenantId, userId: row.id, role: record.membership.role });
      }
      return row.id;
    });
  }

  async updateProfile(actor: Actor, userId: string, profile: { name: string; email: string }): Promise<void> {
    await this.platform(actor, (tx) => tx.update(users).set(profile).where(eq(users.id, userId)));
  }

  async setSuperAdmin(actor: Actor, userId: string, value: boolean): Promise<void> {
    await this.platform(actor, (tx) => tx.update(users).set({ isSuperAdmin: value }).where(eq(users.id, userId)));
  }

  countActiveSuperAdmins(actor: Actor): Promise<number> {
    return this.platform(actor, async (tx) => {
      const [row] = await tx
        .select({ total: count() })
        .from(users)
        .where(and(eq(users.isSuperAdmin, true), isNull(users.disabledAt)));
      return Number(row?.total ?? 0);
    });
  }

  async setDisabled(actor: Actor, userId: string, disabled: boolean): Promise<void> {
    await this.platform(actor, async (tx) => {
      await tx
        .update(users)
        .set({ disabledAt: disabled ? new Date() : null })
        .where(eq(users.id, userId));
      if (disabled) await tx.delete(sessions).where(eq(sessions.userId, userId));
    });
  }

  async setPassword(actor: Actor, userId: string, passwordHash: string): Promise<void> {
    await this.platform(actor, async (tx) => {
      const updated = await tx
        .update(accounts)
        .set({ password: passwordHash })
        .where(and(eq(accounts.userId, userId), eq(accounts.providerId, CREDENTIAL_PROVIDER)))
        .returning({ id: accounts.id });
      if (updated.length === 0) {
        await tx.insert(accounts).values({ userId, accountId: userId, providerId: CREDENTIAL_PROVIDER, password: passwordHash });
      }
      await tx.delete(sessions).where(eq(sessions.userId, userId));
    });
  }

  async delete(actor: Actor, userId: string): Promise<void> {
    await this.platform(actor, (tx) => tx.delete(users).where(eq(users.id, userId)));
  }

  listTenants(actor: Actor): Promise<TenantOption[]> {
    return this.platform(actor, (tx) =>
      tx.select({ id: tenants.id, name: tenants.name, slug: tenants.slug }).from(tenants).orderBy(asc(tenants.name)),
    );
  }

  findTenant(actor: Actor, tenantId: string): Promise<TenantOption | null> {
    return this.platform(actor, async (tx) => {
      const [tenant] = await tx
        .select({ id: tenants.id, name: tenants.name, slug: tenants.slug })
        .from(tenants)
        .where(eq(tenants.id, tenantId))
        .limit(1);
      return tenant ?? null;
    });
  }

  countOwners(actor: Actor, tenantId: string): Promise<number> {
    return this.platform(actor, async (tx) => {
      const [row] = await tx
        .select({ total: count() })
        .from(tenantMembers)
        .where(and(eq(tenantMembers.tenantId, tenantId), eq(tenantMembers.role, "owner")));
      return Number(row?.total ?? 0);
    });
  }

  async addMembership(actor: Actor, userId: string, tenantId: string, role: MemberRole): Promise<boolean> {
    try {
      await this.platform(actor, (tx) => tx.insert(tenantMembers).values({ tenantId, userId, role }));
      return true;
    } catch (error) {
      if (isUniqueViolation(error)) return false;
      throw error;
    }
  }

  async changeMembershipRole(actor: Actor, userId: string, tenantId: string, role: MemberRole): Promise<void> {
    await this.platform(actor, async (tx) => {
      await tx
        .update(tenantMembers)
        .set({ role })
        .where(and(eq(tenantMembers.tenantId, tenantId), eq(tenantMembers.userId, userId)));
      if (role !== "editor") {
        await tx
          .delete(memberModulePermissions)
          .where(and(eq(memberModulePermissions.tenantId, tenantId), eq(memberModulePermissions.userId, userId)));
      }
    });
  }

  async removeMembership(actor: Actor, userId: string, tenantId: string): Promise<void> {
    await this.platform(actor, (tx) =>
      tx.delete(tenantMembers).where(and(eq(tenantMembers.tenantId, tenantId), eq(tenantMembers.userId, userId))),
    );
  }
}

const USER_COLUMNS = {
  id: users.id,
  name: users.name,
  email: users.email,
  isSuperAdmin: users.isSuperAdmin,
  disabledAt: users.disabledAt,
  createdAt: users.createdAt,
};

type UserRow = Omit<ManagedUser, "memberships">;

async function withMemberships(tx: Transaction, rows: UserRow[]): Promise<ManagedUser[]> {
  if (rows.length === 0) return [];
  const links = await tx
    .select({
      userId: tenantMembers.userId,
      tenantId: tenants.id,
      tenantSlug: tenants.slug,
      tenantName: tenants.name,
      role: tenantMembers.role,
    })
    .from(tenantMembers)
    .innerJoin(tenants, eq(tenants.id, tenantMembers.tenantId))
    .where(inArray(tenantMembers.userId, rows.map((row) => row.id)))
    .orderBy(asc(tenants.name));

  const byUser = new Map<string, Membership[]>();
  for (const { userId, ...membership } of links) {
    byUser.set(userId, [...(byUser.get(userId) ?? []), membership]);
  }
  return rows.map((row) => ({
    ...row,
    memberships: (byUser.get(row.id) ?? []).sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.tenantName.localeCompare(b.tenantName)),
  }));
}
