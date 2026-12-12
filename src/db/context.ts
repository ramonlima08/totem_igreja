import { sql } from "drizzle-orm";

import type { Database } from "./client";

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type DbContext = {
  tenantId?: string;
  userId?: string;
  platform?: boolean;
};

/** Executa trabalho numa transação com o contexto de RLS aplicado. */
export type RunInContext = <T>(
  context: DbContext,
  work: (tx: Transaction) => Promise<T>,
) => Promise<T>;

/**
 * Monta as funções de contexto sobre um cliente. As policies de RLS leem
 * `app.current_tenant_id()`, `app.current_user_id()` e `app.is_platform()`;
 * os valores valem só dentro da transação (set_config ... true).
 */
export function createDbContext(db: Database) {
  const withDbContext: RunInContext = (context, work) =>
    db.transaction(async (tx) => {
      await tx.execute(sql`
        select
          set_config('app.tenant_id', ${context.tenantId ?? ""}, true),
          set_config('app.user_id', ${context.userId ?? ""}, true),
          set_config('app.is_platform', ${context.platform ? "on" : "off"}, true)
      `);
      return work(tx);
    });

  return {
    withDbContext,
    /** Acesso a dados de uma igreja. Toda consulta de dado de tenant passa por aqui. */
    withTenant: <T>(tenantId: string, work: (tx: Transaction) => Promise<T>, userId?: string) =>
      withDbContext({ tenantId, userId }, work),
    /** Acesso de super admin da plataforma (atravessa tenants). */
    withPlatform: <T>(work: (tx: Transaction) => Promise<T>, userId?: string) =>
      withDbContext({ platform: true, userId }, work),
  };
}
