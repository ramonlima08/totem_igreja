import "server-only";

import { sql } from "drizzle-orm";

import { db } from "./index";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type DbContext = {
  tenantId?: string;
  userId?: string;
  platform?: boolean;
};

/**
 * Executa `work` numa transação com o contexto usado pelas policies de RLS
 * (`app.current_tenant_id()`, `app.current_user_id()`, `app.is_platform()`).
 * Os valores valem só dentro da transação (set_config ... true).
 */
export async function withDbContext<T>(
  context: DbContext,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`
      select
        set_config('app.tenant_id', ${context.tenantId ?? ""}, true),
        set_config('app.user_id', ${context.userId ?? ""}, true),
        set_config('app.is_platform', ${context.platform ? "on" : "off"}, true)
    `);
    return work(tx);
  });
}

/** Acesso a dados de uma igreja. Toda consulta de dado de tenant passa por aqui. */
export function withTenant<T>(
  tenantId: string,
  work: (tx: Transaction) => Promise<T>,
  userId?: string,
): Promise<T> {
  return withDbContext({ tenantId, userId }, work);
}

/** Acesso de super admin da plataforma (atravessa tenants). */
export function withPlatform<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
  return withDbContext({ platform: true }, work);
}
