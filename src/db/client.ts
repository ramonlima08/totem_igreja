import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";

import * as schema from "./schema";

/**
 * Cria o cliente Drizzle sobre um pool. Sem `server-only` de propósito: scripts
 * (seed, jobs) montam o próprio pool; o app usa o singleton de `./index`.
 */
export function createDb(pool: Pool) {
  return drizzle(pool, { schema });
}

export type Database = ReturnType<typeof createDb>;
