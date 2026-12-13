import { and, asc, count, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import type { ChurchAccess } from "@/shared/kernel/church-access";
import { isUniqueViolation } from "@/db/errors";
import { accounts, plans, tenantMembers, tenantModules, tenants, users } from "@/db/schema";

import { SlugTakenError, type Actor, type TenantRepository } from "../domain/ports";
import type { MyTenant, NewTenantRecord, TenantSummary } from "../domain/tenant";

const MODULE_POSITION_STEP = 10;
const CREDENTIAL_PROVIDER = "credential";

export class DrizzleTenantRepository implements TenantRepository {
  constructor(private readonly run: RunInContext) {}

  listAll(actor: Actor): Promise<TenantSummary[]> {
    return this.run({ platform: true, userId: actor.userId }, (tx) => {
      const moduleCounts = tx
        .select({ tenantId: tenantModules.tenantId, total: count().as("total") })
        .from(tenantModules)
        .groupBy(tenantModules.tenantId)
        .as("module_counts");

      return tx
        .select({
          id: tenants.id,
          slug: tenants.slug,
          name: tenants.name,
          status: tenants.status,
          planName: plans.name,
          moduleCount: moduleCounts.total,
          createdAt: tenants.createdAt,
        })
        .from(tenants)
        .innerJoin(plans, eq(plans.id, tenants.planId))
        .leftJoin(moduleCounts, eq(moduleCounts.tenantId, tenants.id))
        .orderBy(asc(tenants.name))
        .then((rows) => rows.map((row) => ({ ...row, moduleCount: Number(row.moduleCount ?? 0) })));
    });
  }

  listForMember(userId: string): Promise<MyTenant[]> {
    // Sem modo plataforma: a RLS só devolve as igrejas em que o usuário é membro.
    return this.run({ userId }, (tx) =>
      tx
        .select({ id: tenants.id, slug: tenants.slug, name: tenants.name, role: tenantMembers.role })
        .from(tenantMembers)
        .innerJoin(tenants, eq(tenants.id, tenantMembers.tenantId))
        .where(eq(tenantMembers.userId, userId))
        .orderBy(asc(tenants.name)),
    );
  }

  async findAccess(slug: string, actor: Actor): Promise<ChurchAccess | null> {
    if (actor.isSuperAdmin) {
      const [tenant] = await this.run({ platform: true, userId: actor.userId }, (tx) =>
        tx
          .select({ id: tenants.id, slug: tenants.slug, name: tenants.name, timezone: tenants.timezone })
          .from(tenants)
          .where(and(eq(tenants.slug, slug), eq(tenants.status, "active")))
          .limit(1),
      );
      return tenant ? { tenant, userId: actor.userId, role: "platform" } : null;
    }

    // Sem modo plataforma: a RLS só devolve vínculos do próprio usuário.
    const [row] = await this.run({ userId: actor.userId }, (tx) =>
      tx
        .select({ id: tenants.id, slug: tenants.slug, name: tenants.name, timezone: tenants.timezone, role: tenantMembers.role })
        .from(tenantMembers)
        .innerJoin(tenants, eq(tenants.id, tenantMembers.tenantId))
        .where(and(eq(tenantMembers.userId, actor.userId), eq(tenants.slug, slug), eq(tenants.status, "active")))
        .limit(1),
    );
    if (!row) return null;
    const { role, ...tenant } = row;
    return { tenant, userId: actor.userId, role };
  }

  slugExists(slug: string): Promise<boolean> {
    return this.run({ platform: true }, async (tx) => {
      const rows = await tx.select({ id: tenants.id }).from(tenants).where(eq(tenants.slug, slug)).limit(1);
      return rows.length > 0;
    });
  }

  async create(record: NewTenantRecord, actor: Actor): Promise<{ id: string }> {
    try {
      return await this.run({ platform: true, userId: actor.userId }, async (tx) => {
        const [tenant] = await tx
          .insert(tenants)
          .values({
            name: record.name,
            slug: record.slug,
            planId: record.planId,
            legalName: record.legalName,
            cnpj: record.cnpj,
          })
          .returning({ id: tenants.id });

        let ownerId: string;
        if (record.owner.kind === "existing") {
          ownerId = record.owner.userId;
        } else {
          const [user] = await tx
            .insert(users)
            .values({ name: record.owner.name, email: record.owner.email, emailVerified: true })
            .returning({ id: users.id });
          ownerId = user.id;
          await tx.insert(accounts).values({
            userId: ownerId,
            accountId: ownerId,
            providerId: CREDENTIAL_PROVIDER,
            password: record.owner.passwordHash,
          });
        }

        await tx.insert(tenantMembers).values({ tenantId: tenant.id, userId: ownerId, role: "owner" });

        await tx.insert(tenantModules).values(
          record.modules.map((module, index) => ({
            tenantId: tenant.id,
            moduleType: module.moduleType,
            slug: module.slug,
            title: module.title,
            subtitle: module.subtitle,
            icon: module.icon,
            position: (index + 1) * MODULE_POSITION_STEP,
            formSchema: module.formSchema ?? null,
            config: module.config ?? {},
          })),
        );

        return tenant;
      });
    } catch (error) {
      if (isUniqueViolation(error, "tenants_slug_unique")) throw new SlugTakenError(record.slug);
      throw error;
    }
  }
}
