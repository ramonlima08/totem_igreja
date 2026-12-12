// Grupo 4 — pessoas e caixa de entrada: cadastro leve de pessoas, termos (LGPD e
// uso de imagem) e tudo o que chega do totem (visitante, oração, inscrições…).
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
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
import { tenantModules } from "./modules";
import { tenants } from "./platform";

export const termsKind = pgEnum("terms_kind", ["privacy", "image_use"]);
export const submissionKind = pgEnum("submission_kind", [
  "visitor",
  "prayer",
  "enrollment",
  "volunteer",
  "contact",
]);
export const submissionStatus = pgEnum("submission_status", [
  "new",
  "in_progress",
  "done",
  "archived",
]);
export const enrollmentStatus = pgEnum("enrollment_status", ["confirmed", "waitlist", "cancelled"]);
export const submissionEventType = pgEnum("submission_event_type", [
  "status_changed",
  "assigned",
  "note",
  "notified",
]);

const tenantColumn = () =>
  uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" });

/** Pessoas que interagiram com o totem, sem duplicar pelo telefone. */
export const persons = pgTable(
  "persons",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    name: text("name").notNull(),
    /** Telefone no formato E.164 (+5521999998888). */
    phoneE164: text("phone_e164"),
    email: text("email"),
    neighborhood: text("neighborhood"),
    birthDate: date("birth_date"),
    firstSeenAt: timestampTz("first_seen_at").defaultNow().notNull(),
    lastSeenAt: timestampTz("last_seen_at").defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    unique("persons_tenant_id_id_uq").on(table.tenantId, table.id),
    uniqueIndex("persons_tenant_phone_uq")
      .on(table.tenantId, table.phoneE164)
      .where(sql`${table.phoneE164} IS NOT NULL`),
    index("persons_tenant_name_idx").on(table.tenantId, table.name),
    check("persons_phone_format", sql`${table.phoneE164} IS NULL OR ${table.phoneE164} ~ '^\\+[1-9][0-9]{7,14}$'`),
  ],
);

/**
 * Versões dos termos aceitos no totem. Depois de publicada (published_at), a
 * versão não muda mais: cada aceite aponta para o texto exato que a pessoa viu.
 */
export const termsVersions = pgTable(
  "terms_versions",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    kind: termsKind("kind").notNull(),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    publishedAt: timestampTz("published_at"),
    ...timestamps,
  },
  (table) => [
    unique("terms_versions_tenant_id_id_uq").on(table.tenantId, table.id),
    unique("terms_versions_tenant_kind_version_uq").on(table.tenantId, table.kind, table.version),
    check("terms_versions_version_positive", sql`${table.version} > 0`),
  ],
);

/**
 * Tudo o que chega do totem. O id é gerado no aparelho: reenviar a fila offline
 * não duplica. O totem não lê inscrições (RLS), então o servidor insere e trata
 * chave duplicada (23505) como "já recebido" — ON CONFLICT DO NOTHING esbarra na RLS.
 */
export const submissions = pgTable(
  "submissions",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    kind: submissionKind("kind").notNull(),
    itemId: uuid("item_id"),
    lifeGroupId: uuid("life_group_id"),
    personId: uuid("person_id"),
    /** Totem que enviou. FK com ON DELETE SET NULL (device_id) na migration manual. */
    deviceId: uuid("device_id"),
    /** Respostas do formulário, conforme o form_schema vigente no envio. */
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    status: submissionStatus("status").notNull().default("new"),
    enrollmentStatus: enrollmentStatus("enrollment_status"),
    termsVersionId: uuid("terms_version_id"),
    consentAt: timestampTz("consent_at"),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    /** Hora do envio no aparelho (pode chegar depois, pela fila offline). */
    clientCreatedAt: timestampTz("client_created_at"),
    receivedAt: timestampTz("received_at").defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    unique("submissions_tenant_id_id_uq").on(table.tenantId, table.id),
    // NO ACTION: módulo, item ou grupo com inscrições não some sem querer
    // (desative ou arquive); a exclusão da igreja inteira continua funcionando.
    foreignKey({
      name: "submissions_module_fk",
      columns: [table.tenantId, table.tenantModuleId],
      foreignColumns: [tenantModules.tenantId, tenantModules.id],
    }),
    foreignKey({
      name: "submissions_item_fk",
      columns: [table.tenantId, table.itemId],
      foreignColumns: [items.tenantId, items.id],
    }),
    foreignKey({
      name: "submissions_life_group_fk",
      columns: [table.tenantId, table.lifeGroupId],
      foreignColumns: [lifeGroups.tenantId, lifeGroups.id],
    }),
    foreignKey({
      name: "submissions_person_fk",
      columns: [table.tenantId, table.personId],
      foreignColumns: [persons.tenantId, persons.id],
    }),
    foreignKey({
      name: "submissions_terms_fk",
      columns: [table.tenantId, table.termsVersionId],
      foreignColumns: [termsVersions.tenantId, termsVersions.id],
    }),
    index("submissions_inbox_idx").on(table.tenantId, table.tenantModuleId, table.receivedAt.desc()),
    index("submissions_status_idx").on(table.tenantId, table.status),
    index("submissions_item_idx")
      .on(table.tenantId, table.itemId, table.enrollmentStatus)
      .where(sql`${table.itemId} IS NOT NULL`),
    index("submissions_person_idx")
      .on(table.tenantId, table.personId)
      .where(sql`${table.personId} IS NOT NULL`),
    check(
      "submissions_enrollment_shape",
      sql`(${table.kind} = 'enrollment') = (${table.itemId} IS NOT NULL AND ${table.enrollmentStatus} IS NOT NULL)`,
    ),
    check(
      "submissions_consent_shape",
      sql`${table.termsVersionId} IS NULL OR ${table.consentAt} IS NOT NULL`,
    ),
    check(
      "submissions_anonymous_shape",
      sql`NOT ${table.isAnonymous} OR ${table.personId} IS NULL`,
    ),
  ],
);

/** Histórico da inscrição: mudanças de status, anotações e avisos enviados. Só cresce. */
export const submissionEvents = pgTable(
  "submission_events",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    submissionId: uuid("submission_id").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    type: submissionEventType("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestampTz("created_at").defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      name: "submission_events_submission_fk",
      columns: [table.tenantId, table.submissionId],
      foreignColumns: [submissions.tenantId, submissions.id],
    }).onDelete("cascade"),
    index("submission_events_submission_idx").on(
      table.tenantId,
      table.submissionId,
      table.createdAt,
    ),
  ],
);
