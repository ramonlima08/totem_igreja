// ADVEC Niterói: planos, super admin, a igreja e o conteúdo do totem.
//
//   npm run db:seed:advec           (banco do .env)        — recria o conteúdo
//   npm run db:seed:advec:vercel    (banco do .env.vercel) — recria o conteúdo
//   tsx scripts/seed-advec-niteroi.ts --completar          — usado no build da Vercel
//
// Modo normal: APAGA e recria o conteúdo e as inscrições da ADVEC Niterói a partir de
// scripts/data/advec-niteroi.ts.
// Modo --completar: não apaga nada. Cria o que não existe (planos, admin, igreja) e preenche
// só os módulos que ainda estão vazios no banco — ex.: um módulo novo no arquivo de dados
// aparece no próximo deploy, sem mexer no que já existe nem nas inscrições.
// Em nenhum modo a senha de um admin já existente é alterada.
import { ADVEC_NITEROI } from "./data/advec-niteroi";
import { describeDatabase, ensurePlans, ensureSuperAdmin, ensureTenant, openSeedDb, runSeed } from "./lib/seed-base";
import { seedChurchContent } from "./lib/seed-content";

const ADMIN = { name: "Administrador", email: "admin@teste.com", password: "123456" };
const TENANT = { name: "ADVEC Niterói", slug: "advec-niteroi", planCode: "completo" };
// --primeira-vez: nome antigo do modo, mantido por compatibilidade.
const fillMissing = process.argv.includes("--completar") || process.argv.includes("--primeira-vez");

runSeed("seed da ADVEC Niterói", async () => {
  const db = openSeedDb({ allowProduction: fillMissing });
  console.log(`Banco: ${describeDatabase()}${fillMissing ? " (modo completar)" : ""}`);
  try {
    await ensurePlans(db);
    const adminId = await ensureSuperAdmin(db, ADMIN, { resetPassword: false });
    const tenant = await ensureTenant(db, adminId, { ...TENANT, ownerEmail: ADMIN.email });
    const mode = fillMissing && !tenant.created ? "fill-missing" : "replace";
    await seedChurchContent(db, tenant.id, ADVEC_NITEROI, { mode });
    console.log(`Totem: /totem/${TENANT.slug}`);
  } finally {
    await db.close();
  }
});
