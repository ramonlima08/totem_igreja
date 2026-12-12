// ADVEC Niterói: planos, super admin, a igreja e o conteúdo do totem.
//
//   npm run db:seed:advec           (banco do .env)        — recria o conteúdo
//   npm run db:seed:advec:vercel    (banco do .env.vercel) — recria o conteúdo
//   tsx scripts/seed-advec-niteroi.ts --primeira-vez       — usado no build da Vercel
//
// Modo normal: APAGA e recria o conteúdo e as inscrições da ADVEC Niterói a partir de
// scripts/data/advec-niteroi.ts (use para atualizar o totem depois de editar o arquivo).
// Modo --primeira-vez: só cria o que não existe; se a igreja já existe, não mexe em nada.
// Em nenhum modo a senha de um admin já existente é alterada.
import { ADVEC_NITEROI } from "./data/advec-niteroi";
import { describeDatabase, ensurePlans, ensureSuperAdmin, ensureTenant, openSeedDb, runSeed } from "./lib/seed-base";
import { seedChurchContent } from "./lib/seed-content";

const ADMIN = { name: "Administrador", email: "admin@teste.com", password: "123456" };
const TENANT = { name: "ADVEC Niterói", slug: "advec-niteroi", planCode: "completo" };
const firstRunOnly = process.argv.includes("--primeira-vez");

runSeed("seed da ADVEC Niterói", async () => {
  const db = openSeedDb({ allowProduction: firstRunOnly });
  console.log(`Banco: ${describeDatabase()}${firstRunOnly ? " (modo primeira vez)" : ""}`);
  try {
    await ensurePlans(db);
    const adminId = await ensureSuperAdmin(db, ADMIN, { resetPassword: false });
    const tenant = await ensureTenant(db, adminId, { ...TENANT, ownerEmail: ADMIN.email });

    if (firstRunOnly && !tenant.created) {
      console.log("Conteúdo mantido (a igreja já existia). Para atualizar: npm run db:seed:advec:vercel");
      return;
    }
    await seedChurchContent(db, tenant.id, ADVEC_NITEROI);
    console.log(`Conteúdo do totem criado. Totem: /totem/${TENANT.slug}`);
  } finally {
    await db.close();
  }
});
