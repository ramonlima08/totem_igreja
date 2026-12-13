import { and, asc, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { isUniqueViolation } from "@/db/errors";
import { accounts, memberModulePermissions, tenantMembers, tenantModules, users } from "@/db/schema";
import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { TeamRepository } from "../domain/ports";
import type { Member, MemberRole, ModulePermission, TeamModule } from "../domain/team";

const CREDENTIAL_PROVIDER = "credential";
const ROLE_ORDER: Record<MemberRole, number> = { owner: 0, admin: 1, editor: 2 };

export class DrizzleTeamRepository implements TeamRepository {
  constructor(private readonly run: RunInContext) {}

  list(scope: ChurchScope): Promise<Member[]> {
    return this.members(scope, null);
  }

  async find(scope: ChurchScope, userId: string): Promise<Member | null> {
    const [member] = await this.members(scope, userId);
    return member ?? null;
  }

  listModules(scope: ChurchScope): Promise<TeamModule[]> {
    return this.run(scope, (tx) =>
      tx
        .select({ id: tenantModules.id, title: tenantModules.title, moduleType: tenantModules.moduleType })
        .from(tenantModules)
        .where(eq(tenantModules.tenantId, scope.tenantId))
        .orderBy(asc(tenantModules.position)),
    );
  }

  findUserIdByEmail(email: string): Promise<string | null> {
    // users não tem RLS (é do login); a busca é exata pelo e-mail.
    return this.run({ platform: true }, async (tx) => {
      const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      return user?.id ?? null;
    });
  }

  createUser(scope: ChurchScope, user: { name: string; email: string; passwordHash: string }): Promise<string> {
    return this.run(scope, async (tx) => {
      const [row] = await tx
        .insert(users)
        .values({ name: user.name, email: user.email, emailVerified: true })
        .returning({ id: users.id });
      await tx.insert(accounts).values({
        userId: row.id,
        accountId: row.id,
        providerId: CREDENTIAL_PROVIDER,
        password: user.passwordHash,
      });
      return row.id;
    });
  }

  async addMember(scope: ChurchScope, userId: string, role: MemberRole): Promise<boolean> {
    try {
      await this.run(scope, (tx) => tx.insert(tenantMembers).values({ tenantId: scope.tenantId, userId, role }));
      return true;
    } catch (error) {
      if (isUniqueViolation(error)) return false;
      throw error;
    }
  }

  async updateRole(scope: ChurchScope, userId: string, role: MemberRole): Promise<void> {
    await this.run(scope, async (tx) => {
      await tx
        .update(tenantMembers)
        .set({ role })
        .where(and(eq(tenantMembers.tenantId, scope.tenantId), eq(tenantMembers.userId, userId)));
      // Administrador pode tudo: permissões por módulo de quando era editor não valem mais.
      if (role !== "editor") {
        await tx
          .delete(memberModulePermissions)
          .where(and(eq(memberModulePermissions.tenantId, scope.tenantId), eq(memberModulePermissions.userId, userId)));
      }
    });
  }

  async removeMember(scope: ChurchScope, userId: string): Promise<void> {
    await this.run(scope, (tx) =>
      tx.delete(tenantMembers).where(and(eq(tenantMembers.tenantId, scope.tenantId), eq(tenantMembers.userId, userId))),
    );
  }

  async replacePermissions(scope: ChurchScope, userId: string, permissions: ModulePermission[]): Promise<void> {
    await this.run(scope, async (tx) => {
      await tx
        .delete(memberModulePermissions)
        .where(and(eq(memberModulePermissions.tenantId, scope.tenantId), eq(memberModulePermissions.userId, userId)));
      if (permissions.length === 0) return;
      await tx.insert(memberModulePermissions).values(
        permissions.map((permission) => ({
          tenantId: scope.tenantId,
          userId,
          tenantModuleId: permission.moduleId,
          canEditContent: permission.canEditContent,
          canViewInbox: permission.canViewInbox,
        })),
      );
    });
  }

  private members(scope: ChurchScope, userId: string | null): Promise<Member[]> {
    return this.run(scope, async (tx) => {
      const conditions = [eq(tenantMembers.tenantId, scope.tenantId)];
      if (userId) conditions.push(eq(tenantMembers.userId, userId));
      const rows = await tx
        .select({ userId: tenantMembers.userId, role: tenantMembers.role, name: users.name, email: users.email })
        .from(tenantMembers)
        .innerJoin(users, eq(users.id, tenantMembers.userId))
        .where(and(...conditions))
        .orderBy(asc(users.name));
      if (rows.length === 0) return [];

      const permissionConditions = [eq(memberModulePermissions.tenantId, scope.tenantId)];
      if (userId) permissionConditions.push(eq(memberModulePermissions.userId, userId));
      const permissions = await tx
        .select({
          userId: memberModulePermissions.userId,
          moduleId: memberModulePermissions.tenantModuleId,
          canEditContent: memberModulePermissions.canEditContent,
          canViewInbox: memberModulePermissions.canViewInbox,
        })
        .from(memberModulePermissions)
        .where(and(...permissionConditions));

      return rows
        .map((row) => ({
          ...row,
          permissions: permissions
            .filter((permission) => permission.userId === row.userId)
            .map(({ moduleId, canEditContent, canViewInbox }) => ({ moduleId, canEditContent, canViewInbox })),
        }))
        .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
    });
  }
}
