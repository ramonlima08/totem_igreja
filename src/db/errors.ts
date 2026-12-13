/** Erro do Postgres, direto do `pg` ou embrulhado pelo Drizzle (DrizzleQueryError.cause). */
type PgError = { code?: string; constraint?: string };

function pgError(error: unknown): PgError | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const candidate = error as PgError & { cause?: unknown };
  if (candidate.code) return candidate;
  return candidate.cause ? pgError(candidate.cause) : undefined;
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const pg = pgError(error);
  return pg?.code === PG_UNIQUE_VIOLATION && (!constraint || pg.constraint === constraint);
}

/** Código SQLSTATE do erro (ex.: "23505", ou "TI001" dos nossos triggers). */
export function pgErrorCode(error: unknown): string | undefined {
  return pgError(error)?.code;
}
