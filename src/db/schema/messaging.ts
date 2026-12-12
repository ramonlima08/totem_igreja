// Grupo 5 — líderes e avisos: quem recebe cada aviso, provedor de WhatsApp de
// cada igreja (Evolution API hoje, API oficial da Meta depois), modelos de
// mensagem e a fila de envio processada por um worker.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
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
import { users } from "./auth";
import { items, lifeGroups } from "./content";
import { submissions } from "./inbox";
import { tenantModules } from "./modules";
import { tenants } from "./platform";

export const notificationChannel = pgEnum("notification_channel", ["whatsapp", "email"]);
export const messagingProvider = pgEnum("messaging_provider", ["evolution", "meta"]);
export const outboxStatus = pgEnum("outbox_status", [
  "pending",
  "sending",
  "sent",
  "failed",
  "cancelled",
]);

const tenantColumn = () =>
  uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" });

const PHONE_E164 = "'^\\+[1-9][0-9]{7,14}$'";

/** Líderes e responsáveis que recebem avisos (com ou sem login no admin). */
export const contacts = pgTable(
  "contacts",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    name: text("name").notNull(),
    whatsappE164: text("whatsapp_e164"),
    email: text("email"),
    /** Preenchido quando o líder também acessa o admin. */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    unique("contacts_tenant_id_id_uq").on(table.tenantId, table.id),
    uniqueIndex("contacts_tenant_whatsapp_uq")
      .on(table.tenantId, table.whatsappE164)
      .where(sql`${table.whatsappE164} IS NOT NULL`),
    check(
      "contacts_whatsapp_format",
      sql`${table.whatsappE164} IS NULL OR ${table.whatsappE164} ~ ${sql.raw(PHONE_E164)}`,
    ),
    check("contacts_has_channel", sql`${table.whatsappE164} IS NOT NULL OR ${table.email} IS NOT NULL`),
  ],
);

/**
 * Quem recebe o quê. Sem item/grupo = todo envio do módulo; com item ou grupo
 * de vida = só os envios daquele item/grupo (ex.: inscrição nos Jovens → líder
 * dos Jovens).
 */
export const notificationRoutes = pgTable(
  "notification_routes",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    itemId: uuid("item_id"),
    lifeGroupId: uuid("life_group_id"),
    contactId: uuid("contact_id").notNull(),
    channel: notificationChannel("channel").notNull().default("whatsapp"),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      name: "notification_routes_module_fk",
      columns: [table.tenantId, table.tenantModuleId],
      foreignColumns: [tenantModules.tenantId, tenantModules.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "notification_routes_item_fk",
      columns: [table.tenantId, table.itemId],
      foreignColumns: [items.tenantId, items.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "notification_routes_life_group_fk",
      columns: [table.tenantId, table.lifeGroupId],
      foreignColumns: [lifeGroups.tenantId, lifeGroups.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "notification_routes_contact_fk",
      columns: [table.tenantId, table.contactId],
      foreignColumns: [contacts.tenantId, contacts.id],
    }).onDelete("cascade"),
    unique("notification_routes_scope_uq")
      .on(
        table.tenantId,
        table.tenantModuleId,
        table.itemId,
        table.lifeGroupId,
        table.contactId,
        table.channel,
      )
      .nullsNotDistinct(),
    index("notification_routes_module_idx").on(table.tenantId, table.tenantModuleId),
    check(
      "notification_routes_single_scope",
      sql`${table.itemId} IS NULL OR ${table.lifeGroupId} IS NULL`,
    ),
  ],
);

/**
 * Provedor de WhatsApp da igreja. Sem linha = usa o número padrão da plataforma.
 * A chave da API fica cifrada pela aplicação (AES-GCM com chave do ambiente);
 * o banco nunca vê o segredo em texto puro.
 */
export const messagingConfigs = pgTable(
  "messaging_configs",
  {
    tenantId: uuid("tenant_id")
      .primaryKey()
      .references(() => tenants.id, { onDelete: "cascade" }),
    provider: messagingProvider("provider").notNull().default("evolution"),
    /** Evolution: URL do servidor. Meta: vazio (usa a Graph API). */
    baseUrl: text("base_url"),
    /** Evolution: nome da instância. Meta: phone_number_id. */
    instanceName: text("instance_name").notNull(),
    senderNumber: text("sender_number"),
    secretCiphertext: text("secret_ciphertext").notNull(),
    active: boolean("active").notNull().default(true),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    check(
      "messaging_configs_sender_format",
      sql`${table.senderNumber} IS NULL OR ${table.senderNumber} ~ ${sql.raw(PHONE_E164)}`,
    ),
    check(
      "messaging_configs_evolution_url",
      sql`${table.provider} <> 'evolution' OR coalesce(${table.baseUrl} ~ '^https?://', false)`,
    ),
  ],
);

/**
 * Modelos de mensagem com variáveis ({{nome}}, {{telefone}}, {{item}}…).
 * tenant_id nulo = modelo padrão da plataforma; a igreja pode sobrescrever.
 */
export const messageTemplates = pgTable(
  "message_templates",
  {
    id: primaryId(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
    eventKey: text("event_key").notNull(),
    channel: notificationChannel("channel").notNull().default("whatsapp"),
    subject: text("subject"),
    body: text("body").notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    unique("message_templates_scope_uq")
      .on(table.tenantId, table.eventKey, table.channel)
      .nullsNotDistinct(),
    check("message_templates_event_key_format", sql`${table.eventKey} ~ '^[a-z]+(\\.[a-z_]+)+$'`),
  ],
);

/**
 * Fila de envio. O worker pega os pendentes com FOR UPDATE SKIP LOCKED, envia e
 * reagenda em caso de falha (next_attempt_at com espera crescente).
 * contact_id tem FK com ON DELETE SET NULL (contact_id) criada na migration
 * manual: apagar o líder mantém o histórico de envios.
 */
export const notificationOutbox = pgTable(
  "notification_outbox",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    submissionId: uuid("submission_id"),
    contactId: uuid("contact_id"),
    channel: notificationChannel("channel").notNull(),
    toAddress: text("to_address").notNull(),
    /** Mensagem já montada: { text } ou { subject, text }. */
    payload: jsonb("payload").$type<{ text: string; subject?: string }>().notNull(),
    status: outboxStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestampTz("next_attempt_at").defaultNow().notNull(),
    lockedAt: timestampTz("locked_at"),
    provider: messagingProvider("provider"),
    providerMessageId: text("provider_message_id"),
    lastError: text("last_error"),
    sentAt: timestampTz("sent_at"),
    ...timestamps,
  },
  (table) => [
    // Apagar a inscrição (LGPD) apaga também as mensagens com os dados dela.
    foreignKey({
      name: "notification_outbox_submission_fk",
      columns: [table.tenantId, table.submissionId],
      foreignColumns: [submissions.tenantId, submissions.id],
    }).onDelete("cascade"),
    // Reprocessar o mesmo envio não avisa o líder duas vezes.
    uniqueIndex("notification_outbox_dedup_uq")
      .on(table.submissionId, table.contactId, table.channel)
      .where(sql`${table.submissionId} IS NOT NULL AND ${table.contactId} IS NOT NULL`),
    index("notification_outbox_due_idx")
      .on(table.nextAttemptAt)
      .where(sql`${table.status} = 'pending'`),
    index("notification_outbox_stuck_idx")
      .on(table.lockedAt)
      .where(sql`${table.status} = 'sending'`),
    index("notification_outbox_tenant_created_idx").on(table.tenantId, table.createdAt),
    check("notification_outbox_attempts_positive", sql`${table.attempts} >= 0`),
    check(
      "notification_outbox_sent_shape",
      sql`(${table.status} = 'sent') = (${table.sentAt} IS NOT NULL)`,
    ),
  ],
);
