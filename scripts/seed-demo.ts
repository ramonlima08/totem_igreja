// Conteúdo de demonstração da Igreja One (cultos, eventos, liderança…).
// Apaga e recria o conteúdo e os envios da Igreja One a cada execução.
//   npm run db:seed:demo   (depois de npm run db:seed)
import { eq } from "drizzle-orm";

import { tenants } from "@/db/schema";

import { IGREJA_ONE } from "./data/igreja-one";
import { openSeedDb, runSeed } from "./lib/seed-base";
import { seedChurchContent } from "./lib/seed-content";

runSeed("seed de demonstração", async () => {
  const db = openSeedDb();
  try {
    const [tenant] = await db.withPlatform((tx) => tx.select({ id: tenants.id }).from(tenants).where(eq(tenants.slug, "igreja-one")));
    if (!tenant) throw new Error("Igreja One não encontrada. Rode antes: npm run db:seed");
    await seedChurchContent(db, tenant.id, IGREJA_ONE);
    console.log("Conteúdo de demonstração da Igreja One criado. Totem: /totem/igreja-one");
  } finally {
    await db.close();
  }
});
