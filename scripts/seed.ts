// Dados de desenvolvimento: planos, super admin e a Igreja One.
// Pode rodar várias vezes: o que já existe é mantido (a senha do admin é redefinida).
//   npm run db:seed
import { describeDatabase, ensurePlans, ensureSuperAdmin, ensureTenant, openSeedDb, runSeed } from "./lib/seed-base";

// Credenciais só de desenvolvimento (pedidas para testes locais).
const DEV_ADMIN = { name: "Administrador", email: "admin@teste.com", password: "123456" };

runSeed("seed", async () => {
  const db = openSeedDb();
  console.log(`Banco: ${describeDatabase()}`);
  try {
    await ensurePlans(db);
    const adminId = await ensureSuperAdmin(db, DEV_ADMIN, { resetPassword: true });
    await ensureTenant(db, adminId, { name: "Igreja One", slug: "igreja-one", planCode: "essencial", ownerEmail: DEV_ADMIN.email });
  } finally {
    await db.close();
  }
});
