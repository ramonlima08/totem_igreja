import "server-only";

import { Pool } from "pg";

import { createDb } from "./client";

// Em desenvolvimento o hot reload recria os módulos; guardar o pool no
// globalThis evita abrir um pool novo de conexões a cada recarga.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

export const db = createDb(pool);
export { pool };
