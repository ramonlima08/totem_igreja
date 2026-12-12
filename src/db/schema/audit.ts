// Grupo 7 — auditoria: quem mudou o quê, gravado por trigger no banco.
// Sem FK de propósito: o registro sobrevive à exclusão da igreja ou do usuário.
import { index, jsonb, pgEnum, pgTable, text, uuid, bigint } from "drizzle-orm/pg-core";

import { primaryId, timestampTz } from "./_columns";

export const auditAction = pgEnum("audit_action", ["insert", "update", "delete"]);

/**
 * Preenchida só pelo trigger app.audit_row(); não aceita UPDATE nem DELETE.
 * Segredos (ex.: secret_ciphertext) são mascarados antes de gravar.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: primaryId(),
    tenantId: uuid("tenant_id"),
    userId: uuid("user_id"),
    action: auditAction("action").notNull(),
    tableName: text("table_name").notNull(),
    /** Chave do registro alterado, ex.: { "id": "…" } ou { "user_id": "…" }. */
    recordKey: jsonb("record_key").$type<Record<string, unknown>>().notNull(),
    oldData: jsonb("old_data").$type<Record<string, unknown>>(),
    newData: jsonb("new_data").$type<Record<string, unknown>>(),
    changedFields: text("changed_fields").array(),
    /** Agrupa as linhas alteradas pela mesma transação. */
    txId: bigint("tx_id", { mode: "number" }).notNull(),
    at: timestampTz("at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_log_tenant_at_idx").on(table.tenantId, table.at.desc()),
    index("audit_log_record_idx").on(table.tableName, table.recordKey),
  ],
);
