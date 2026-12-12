// Dados de desenvolvimento: planos, usuário administrador e a Igreja One.
// Pode rodar várias vezes: o que já existe é mantido (a senha do admin é redefinida).
//   npm run db:seed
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

// Credenciais só de desenvolvimento (pedidas para testes locais).
const DEV_ADMIN = { name: "Administrador", email: "admin@teste.com", password: "123456" };
const DEV_TENANT = { name: "Igreja One", slug: "igreja-one" };

const PLANS = [
  { code: "essencial", name: "Essencial", maxDevices: 1, maxMessagesMonth: 300 },
  { code: "completo", name: "Completo", maxDevices: 5, maxMessagesMonth: 3000 },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed de desenvolvimento não pode rodar em produção.");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não definida no .env.local ou .env.");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const { withDbContext, withPlatform } = createDbContext(createDb(pool));

  try {
    await withPlatform(async (tx) => {
      await tx
        .insert(plans)
        .values(PLANS.map((plan) => ({ ...plan, allowedModuleTypes: [...MODULE_TYPE_KEYS] })))
        .onConflictDoNothing({ target: plans.code });
    });
    console.log(`Planos: ${PLANS.map((p) => p.name).join(", ")}`);

    const adminId = await ensureDevAdmin(withPlatform);
    console.log(`Usuário: ${DEV_ADMIN.email} (super admin)`);

    const tenancy = composeTenancy(withDbContext);
    const actor = { userId: adminId, isSuperAdmin: true };
    const listed = await tenancy.listTenants(actor);
    if (!listed.ok) throw new Error(listed.error.message);

    if (listed.value.some((tenant) => tenant.slug === DEV_TENANT.slug)) {
      console.log(`Igreja: ${DEV_TENANT.name} já existe`);
    } else {
      const [essencial] = (await tenancy.listPlans()).filter((plan) => plan.code === "essencial");
      const result = await tenancy.createTenant(
        { ...DEV_TENANT, planId: essencial.id, ownerEmail: DEV_ADMIN.email },
        actor,
      );
      if (!result.ok) throw new Error(result.error.message);
      console.log(`Igreja: ${DEV_TENANT.name} criada (/${result.value.slug}) com o menu padrão`);
    }
  } finally {
    await pool.end();
  }
}

/** Cria (ou atualiza) o administrador de desenvolvimento com login por senha. */
async function ensureDevAdmin(
  withPlatform: ReturnType<typeof createDbContext>["withPlatform"],
): Promise<string> {
  const passwordHash = await new BetterAuthPasswordHasher().hash(DEV_ADMIN.password);

  return withPlatform(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name: DEV_ADMIN.name, email: DEV_ADMIN.email, emailVerified: true, isSuperAdmin: true })
      .onConflictDoUpdate({ target: users.email, set: { isSuperAdmin: true } })
      .returning({ id: users.id });

    const updated = await tx
      .update(accounts)
      .set({ password: passwordHash })
      .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "credential")))
      .returning({ id: accounts.id });

    if (updated.length === 0) {
      await tx.insert(accounts).values({
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password: passwordHash,
      });
    }
    return user.id;
  });
}

main().catch((error) => {
  console.error("Falha no seed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
