// Grupo 6 — totens e offline: aparelhos pareados por código, sinal de vida e
// snapshots do conteúdo que o totem baixa para funcionar sem internet.
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { primaryId, timestampTz, timestamps } from "./_columns";
import { tenants } from "./platform";

export const deviceStatus = pgEnum("device_status", ["pending", "active", "revoked"]);

/** Ajustes do totem definidos no admin. */
export type DeviceSettings = {
  /** Segundos sem toque até voltar ao stand-by. */
  idleSeconds?: number;
  orientation?: "portrait" | "landscape";
  /** Módulos exibidos neste totem; vazio = todos os ativos. */
  moduleIds?: string[];
};

/**
 * Totem físico. O admin cadastra e recebe um código de pareamento (validade
 * curta); o totem digita o código e recebe um token, guardado aqui só como
 * hash SHA-256. Toda chamada do totem resolve a igreja pelo token_hash.
 */
export const devices = pgTable(
  "devices",
  {
    id: primaryId(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    location: text("location"),
    status: deviceStatus("status").notNull().default("pending"),
    pairingCode: text("pairing_code"),
    pairingExpiresAt: timestampTz("pairing_expires_at"),
    tokenHash: text("token_hash"),
    pairedAt: timestampTz("paired_at"),
    revokedAt: timestampTz("revoked_at"),
    settings: jsonb("settings").$type<DeviceSettings>().notNull().default({}),
    // Sinal de vida (heartbeat) enviado pelo totem.
    lastSeenAt: timestampTz("last_seen_at"),
    appVersion: text("app_version"),
    /** Versão de conteúdo que o totem tem em mãos. */
    contentVersion: bigint("content_version", { mode: "number" }),
    /** Envios guardados no aparelho esperando internet. */
    outboxSize: integer("outbox_size").notNull().default(0),
    /** Diferença entre o relógio do totem e o do servidor, em segundos. */
    clockDriftS: integer("clock_drift_s"),
    ...timestamps,
  },
  (table) => [
    unique("devices_tenant_id_id_uq").on(table.tenantId, table.id),
    // Pareamento e token são procurados sem saber a igreja: únicos no sistema.
    uniqueIndex("devices_pairing_code_uq")
      .on(table.pairingCode)
      .where(sql`${table.pairingCode} IS NOT NULL`),
    uniqueIndex("devices_token_hash_uq")
      .on(table.tokenHash)
      .where(sql`${table.tokenHash} IS NOT NULL`),
    index("devices_tenant_last_seen_idx").on(table.tenantId, table.lastSeenAt),
    check(
      "devices_pairing_code_format",
      sql`${table.pairingCode} IS NULL OR ${table.pairingCode} ~ '^[A-Z0-9]{6,8}$'`,
    ),
    check(
      "devices_pairing_shape",
      sql`(${table.pairingCode} IS NULL) = (${table.pairingExpiresAt} IS NULL)`,
    ),
    check(
      "devices_token_hash_format",
      sql`${table.tokenHash} IS NULL OR ${table.tokenHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      "devices_status_shape",
      sql`(${table.status} <> 'active' OR ${table.tokenHash} IS NOT NULL)
        AND (${table.status} <> 'revoked' OR (${table.tokenHash} IS NULL AND ${table.revokedAt} IS NOT NULL))`,
    ),
    check("devices_outbox_size_positive", sql`${table.outboxSize} >= 0`),
  ],
);

/** Item da lista de mídias do snapshot: o totem baixa e confere pelo sha256. */
export type SnapshotMedia = {
  id: string;
  url: string;
  sha256: string;
  sizeBytes: number;
  mimeType: string;
};

/**
 * Pacote completo do conteúdo de uma igreja numa versão. O totem só troca para
 * a versão nova depois de baixar todas as mídias (troca atômica).
 */
export const contentSnapshots = pgTable(
  "content_snapshots",
  {
    id: primaryId(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    version: bigint("version", { mode: "number" }).notNull(),
    manifest: jsonb("manifest").$type<Record<string, unknown>>().notNull(),
    mediaList: jsonb("media_list").$type<SnapshotMedia[]>().notNull().default([]),
    /** SHA-256 do manifest: o totem confere a integridade do que baixou. */
    hash: text("hash").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    builtAt: timestampTz("built_at").defaultNow().notNull(),
  },
  (table) => [
    unique("content_snapshots_tenant_version_uq").on(table.tenantId, table.version),
    check("content_snapshots_hash_format", sql`${table.hash} ~ '^[0-9a-f]{64}$'`),
    check("content_snapshots_version_positive", sql`${table.version} >= 0`),
  ],
);
