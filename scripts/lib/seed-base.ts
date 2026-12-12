// Base comum dos seeds: conexão, planos, super admin e igreja.
import { config } from "dotenv";
import { and, eq } from "drizzle-orm";
import { Pool } from "pg";

import { createDb } from "@/db/client";
import { createDbContext } from "@/db/context";
import { accounts, plans, users } from "@/db/schema";
import { MODULE_TYPE_KEYS } from "@/shared/kernel/module-types";
import { composeTenancy } from "@/modules/tenancy/compose";
import { BetterAuthPasswordHasher } from "@/modules/tenancy/infrastructure/better-auth-password-hasher";

config({ path: [".env.local", ".env"], quiet: true });

export type SeedDb = ReturnType<typeof createDbContext> & { close: () => Promise<void> };

const PLANS = [
  { code: "essencial", name: "Essencial", maxDevices: 1, maxMessagesMonth: 300 },
  { code: "completo", name: "Completo", maxDevices: 5, maxMessagesMonth: 3000 },
];

/** Abre a conexão do seed. Não roda com NODE_ENV=production (proteção contra engano). */
export function openSeedDb(): SeedDb {
  if (process.env.NODE_ENV === "production") throw new Error("Seeds não rodam com NODE_ENV=production.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não definida (.env.local, .env ou --env-file).");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  return { ...createDbContext(createDb(pool)), close: () => pool.end() };
}

/** Mostra só o servidor do banco, sem usuário nem senha. */
export function describeDatabase(): string {
  try {
    const url = new URL(process.env.DATABASE_URL ?? "");
    return `${url.hostname}${url.pathname}`;
  } catch {
    return "(DATABASE_URL inválida)";
  }
}

export async function ensurePlans(db: SeedDb) {
  await db.withPlatform((tx) =>
    tx
      .insert(plans)
      .values(PLANS.map((plan) => ({ ...plan, allowedModuleTypes: [...MODULE_TYPE_KEYS] })))
      .onConflictDoNothing({ target: plans.code }),
  );
  console.log(`Planos: ${PLANS.map((plan) => plan.name).join(", ")}`);
}

type AdminInput = { name: string; email: string; password: string };

/**
 * Garante o super admin com login por senha.
 * resetPassword=false: se a conta já tem senha, ela é mantida (não desfaz a troca feita no painel).
 */
export async function ensureSuperAdmin(db: SeedDb, admin: AdminInput, { resetPassword }: { resetPassword: boolean }) {
  const passwordHash = await new BetterAuthPasswordHasher().hash(admin.password);

  return db.withPlatform(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name: admin.name, email: admin.email, emailVerified: true, isSuperAdmin: true })
      .onConflictDoUpdate({ target: users.email, set: { isSuperAdmin: true } })
      .returning({ id: users.id });

    const credential = and(eq(accounts.userId, user.id), eq(accounts.providerId, "credential"));
    const [existing] = await tx.select({ id: accounts.id }).from(accounts).where(credential);

    if (!existing) {
      await tx.insert(accounts).values({ userId: user.id, accountId: user.id, providerId: "credential", password: passwordHash });
      console.log(`Usuário: ${admin.email} (super admin, senha inicial definida)`);
    } else if (resetPassword) {
      await tx.update(accounts).set({ password: passwordHash }).where(credential);
      console.log(`Usuário: ${admin.email} (super admin, senha redefinida)`);
    } else {
      console.log(`Usuário: ${admin.email} (super admin, senha atual mantida)`);
    }
    return user.id;
  });
}

type TenantInput = { name: string; slug: string; planCode: string; ownerEmail: string };

/** Cria a igreja (com o menu padrão) pelo caso de uso, se ainda não existir. Devolve o id. */
export async function ensureTenant(db: SeedDb, adminId: string, input: TenantInput): Promise<string> {
  const tenancy = composeTenancy(db.withDbContext);
  const actor = { userId: adminId, isSuperAdmin: true };

  const listed = await tenancy.listTenants(actor);
  if (!listed.ok) throw new Error(listed.error.message);
  const existing = listed.value.find((tenant) => tenant.slug === input.slug);
  if (existing) {
    console.log(`Igreja: ${input.name} já existe`);
    return existing.id;
  }

  const plan = (await tenancy.listPlans()).find((candidate) => candidate.code === input.planCode);
  if (!plan) throw new Error(`Plano "${input.planCode}" não encontrado.`);

  const result = await tenancy.createTenant(
    { name: input.name, slug: input.slug, planId: plan.id, ownerEmail: input.ownerEmail },
    actor,
  );
  if (!result.ok) throw new Error(result.error.message);
  console.log(`Igreja: ${input.name} criada (/${input.slug}) com o menu padrão`);

  const created = await tenancy.listTenants(actor);
  if (!created.ok) throw new Error(created.error.message);
  return created.value.find((tenant) => tenant.slug === input.slug)!.id;
}

export function runSeed(name: string, main: () => Promise<void>) {
  main().catch((error) => {
    console.error(`Falha no ${name}:`, error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
