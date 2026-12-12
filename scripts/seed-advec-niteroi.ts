// ADVEC Niterói: planos, super admin, a igreja e o conteúdo do totem — tudo num comando,
// pronto para um banco novo (ex.: o da Vercel). Pode rodar de novo para atualizar o conteúdo.
//
//   npm run db:seed:advec           (banco do .env)
//   npm run db:seed:advec:vercel    (banco do .env.vercel)
//
// Antes, confira os dados em scripts/data/advec-niteroi.ts.
// Reexecutar APAGA o conteúdo e as inscrições da ADVEC Niterói e recria a partir do arquivo.
// A senha do admin só é definida na primeira vez; troque-a no painel em "Alterar senha".
import { ADVEC_NITEROI } from "./data/advec-niteroi";
import { describeDatabase, ensurePlans, ensureSuperAdmin, ensureTenant, openSeedDb, runSeed } from "./lib/seed-base";
import { seedChurchContent } from "./lib/seed-content";

const ADMIN = { name: "Administrador", email: "admin@teste.com", password: "123456" };
const TENANT = { name: "ADVEC Niterói", slug: "advec-niteroi", planCode: "completo" };

runSeed("seed da ADVEC Niterói", async () => {
  const db = openSeedDb();
  console.log(`Banco: ${describeDatabase()}`);
  try {
    await ensurePlans(db);
    const adminId = await ensureSuperAdmin(db, ADMIN, { resetPassword: false });
    const tenantId = await ensureTenant(db, adminId, { ...TENANT, ownerEmail: ADMIN.email });
    await seedChurchContent(db, tenantId, ADVEC_NITEROI);
    console.log(`Conteúdo do totem criado. Totem: /totem/${TENANT.slug}`);
  } finally {
    await db.close();
  }
});
