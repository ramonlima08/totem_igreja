// Grupo 3 — conteúdo exibido no totem, organizado pelo tipo de módulo.
// Toda tabela filha aponta para o módulo/mídia por FK composta (tenant_id, id),
// então o banco impede referências cruzadas entre igrejas.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { primaryId, timestampTz, timestamps } from "./_columns";
import { users } from "./auth";
import type { FormSchema } from "./modules";
import { tenantModules } from "./modules";
import { tenants } from "./platform";

// ---------------------------------------------------------------- enums

export const contentStatus = pgEnum("content_status", ["draft", "published", "archived"]);
export const pageSectionKind = pgEnum("page_section_kind", [
  "text",
  "image",
  "quote",
  "values",
  "contact",
]);
export const testimonyKind = pgEnum("testimony_kind", ["video", "text"]);
export const qrLinkKind = pgEnum("qr_link_kind", [
  "instagram",
  "youtube",
  "facebook",
  "tiktok",
  "whatsapp",
  "site",
  "phone",
  "email",
  "other",
]);
export const pixKeyType = pgEnum("pix_key_type", ["cpf", "cnpj", "email", "phone", "random"]);
/** Como a tela do totem fica montada: deitada (horizontal) ou em pé (vertical). */
export const kioskOrientation = pgEnum("kiosk_orientation", ["landscape", "portrait"]);

// ---------------------------------------------------------------- helpers

const tenantColumn = () =>
  uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" });

/** Campos de publicação: rascunho/publicado e janela de exibição. */
const publication = {
  status: contentStatus("status").notNull().default("draft"),
  publishFrom: timestampTz("publish_from"),
  publishUntil: timestampTz("publish_until"),
};

/** FK composta para o módulo da mesma igreja; apagar o módulo apaga o conteúdo. */
const moduleFk = (
  name: string,
  table: { tenantId: AnyPgColumn; tenantModuleId: AnyPgColumn },
) =>
  foreignKey({
    name,
    columns: [table.tenantId, table.tenantModuleId],
    foreignColumns: [tenantModules.tenantId, tenantModules.id],
  }).onDelete("cascade");

/**
 * FK composta para mídia da mesma igreja; mídia em uso não pode ser apagada.
 * NO ACTION (e não RESTRICT) para a exclusão em cascata da igreja inteira funcionar.
 */
const mediaFk = (name: string, tenantId: AnyPgColumn, mediaId: AnyPgColumn) =>
  foreignKey({
    name,
    columns: [tenantId, mediaId],
    foreignColumns: [media.tenantId, media.id],
  }).onDelete("no action");

const weekdayCheck = (name: string, column: AnyPgColumn) =>
  check(name, sql`${column} BETWEEN 0 AND 6`);

const publishWindowCheck = (name: string, from: AnyPgColumn, until: AnyPgColumn) =>
  check(name, sql`${until} IS NULL OR ${from} IS NULL OR ${until} > ${from}`);

// ---------------------------------------------------------------- mídia

/** Arquivos enviados pela igreja (imagens, vídeos). O binário fica no storage. */
export const media = pgTable(
  "media",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    storageKey: text("storage_key").notNull(),
    originalName: text("original_name"),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    durationS: numeric("duration_s", { precision: 8, scale: 2 }),
    sha256: text("sha256").notNull(),
    altText: text("alt_text"),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    unique("media_tenant_id_id_uq").on(table.tenantId, table.id),
    unique("media_storage_key_uq").on(table.storageKey),
    index("media_tenant_sha256_idx").on(table.tenantId, table.sha256),
    check("media_size_positive", sql`${table.sizeBytes} > 0`),
    check("media_sha256_format", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
  ],
);

// ---------------------------------------------------------------- page

/** Seções de páginas de conteúdo (Nossa igreja, Fale conosco). */
export const pageSections = pgTable(
  "page_sections",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    kind: pageSectionKind("kind").notNull().default("text"),
    title: text("title"),
    body: text("body"),
    mediaId: uuid("media_id"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    position: integer("position").notNull().default(0),
    ...publication,
    ...timestamps,
  },
  (table) => [
    moduleFk("page_sections_module_fk", table),
    mediaFk("page_sections_media_fk", table.tenantId, table.mediaId),
    index("page_sections_module_position_idx").on(
      table.tenantId,
      table.tenantModuleId,
      table.position,
    ),
    publishWindowCheck("page_sections_publish_window", table.publishFrom, table.publishUntil),
  ],
);

// ---------------------------------------------------------------- people

/** Pessoas apresentadas no totem (Nossa liderança). */
export const people = pgTable(
  "people",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    name: text("name").notNull(),
    roleTitle: text("role_title"),
    bio: text("bio"),
    photoMediaId: uuid("photo_media_id"),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    moduleFk("people_module_fk", table),
    mediaFk("people_photo_fk", table.tenantId, table.photoMediaId),
    index("people_module_position_idx").on(table.tenantId, table.tenantModuleId, table.position),
  ],
);

// ---------------------------------------------------------------- schedule

/** Agenda semanal fixa (Cultos). weekday: 0 = domingo … 6 = sábado. */
export const schedules = pgTable(
  "schedules",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    title: text("title").notNull(),
    weekday: smallint("weekday").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time"),
    location: text("location"),
    description: text("description"),
    /** Capa opcional; sem ela o totem mostra o card colorido. */
    coverMediaId: uuid("cover_media_id"),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    moduleFk("schedules_module_fk", table),
    mediaFk("schedules_cover_fk", table.tenantId, table.coverMediaId),
    index("schedules_module_weekday_idx").on(
      table.tenantId,
      table.tenantModuleId,
      table.weekday,
      table.startTime,
    ),
    weekdayCheck("schedules_weekday_range", table.weekday),
    check(
      "schedules_time_order",
      sql`${table.endTime} IS NULL OR ${table.endTime} > ${table.startTime}`,
    ),
  ],
);

// ---------------------------------------------------------------- enrollable

/** Itens com inscrição (Eventos, Batismo, Escola da Palavra, Ministérios). */
export const items = pgTable(
  "items",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    description: text("description"),
    coverMediaId: uuid("cover_media_id"),
    startsAt: timestampTz("starts_at"),
    endsAt: timestampTz("ends_at"),
    location: text("location"),
    enrollmentOpen: boolean("enrollment_open").notNull().default(false),
    enrollmentUntil: timestampTz("enrollment_until"),
    /**
     * null = vagas ilimitadas. Com vagas limitadas, o totem sem internet mostra
     * aviso de instabilidade e não abre o formulário (a vaga só é confirmada online).
     */
    capacity: integer("capacity"),
    /** Sobrescreve o formulário do módulo para este item; null = usa o do módulo. */
    formSchema: jsonb("form_schema").$type<FormSchema>(),
    extra: jsonb("extra").$type<Record<string, unknown>>().notNull().default({}),
    showInStandby: boolean("show_in_standby").notNull().default(false),
    position: integer("position").notNull().default(0),
    ...publication,
    ...timestamps,
  },
  (table) => [
    unique("items_tenant_id_id_uq").on(table.tenantId, table.id),
    moduleFk("items_module_fk", table),
    mediaFk("items_cover_fk", table.tenantId, table.coverMediaId),
    index("items_module_position_idx").on(table.tenantId, table.tenantModuleId, table.position),
    index("items_standby_idx")
      .on(table.tenantId, table.startsAt)
      .where(sql`${table.showInStandby} AND ${table.status} = 'published'`),
    check("items_capacity_positive", sql`${table.capacity} IS NULL OR ${table.capacity} > 0`),
    check(
      "items_period_order",
      sql`${table.endsAt} IS NULL OR ${table.startsAt} IS NULL OR ${table.endsAt} >= ${table.startsAt}`,
    ),
    publishWindowCheck("items_publish_window", table.publishFrom, table.publishUntil),
  ],
);

/** Turmas/horários de um item (ex.: Escola da Palavra às terças e quintas). */
export const itemSessions = pgTable(
  "item_sessions",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    itemId: uuid("item_id").notNull(),
    weekday: smallint("weekday"),
    startsOn: date("starts_on"),
    startTime: time("start_time").notNull(),
    endTime: time("end_time"),
    room: text("room"),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      name: "item_sessions_item_fk",
      columns: [table.tenantId, table.itemId],
      foreignColumns: [items.tenantId, items.id],
    }).onDelete("cascade"),
    index("item_sessions_item_idx").on(table.tenantId, table.itemId),
    check("item_sessions_weekday_range", sql`${table.weekday} IS NULL OR ${table.weekday} BETWEEN 0 AND 6`),
    check("item_sessions_when", sql`${table.weekday} IS NOT NULL OR ${table.startsOn} IS NOT NULL`),
    check(
      "item_sessions_time_order",
      sql`${table.endTime} IS NULL OR ${table.endTime} > ${table.startTime}`,
    ),
  ],
);

// ---------------------------------------------------------------- directory

/** Bairros da igreja, usados no filtro dos Grupos de Vida. */
export const neighborhoods = pgTable(
  "neighborhoods",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    ...timestamps,
  },
  (table) => [
    unique("neighborhoods_tenant_id_id_uq").on(table.tenantId, table.id),
    unique("neighborhoods_tenant_city_name_uq").on(table.tenantId, table.city, table.name),
  ],
);

/** Grupos de Vida (células), pesquisáveis por bairro, dia e público. */
export const lifeGroups = pgTable(
  "life_groups",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    name: text("name").notNull(),
    neighborhoodId: uuid("neighborhood_id"),
    address: text("address"),
    lat: numeric("lat", { precision: 9, scale: 6 }),
    lng: numeric("lng", { precision: 9, scale: 6 }),
    weekday: smallint("weekday").notNull(),
    startTime: time("start_time").notNull(),
    /** Público: Jovens, Casais, Mulheres… (texto livre para filtro). */
    audience: text("audience"),
    hostName: text("host_name"),
    photoMediaId: uuid("photo_media_id"),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    unique("life_groups_tenant_id_id_uq").on(table.tenantId, table.id),
    moduleFk("life_groups_module_fk", table),
    foreignKey({
      name: "life_groups_neighborhood_fk",
      columns: [table.tenantId, table.neighborhoodId],
      foreignColumns: [neighborhoods.tenantId, neighborhoods.id],
    }).onDelete("no action"),
    mediaFk("life_groups_photo_fk", table.tenantId, table.photoMediaId),
    index("life_groups_filter_idx").on(table.tenantId, table.neighborhoodId, table.weekday),
    weekdayCheck("life_groups_weekday_range", table.weekday),
    check("life_groups_lat_range", sql`${table.lat} IS NULL OR ${table.lat} BETWEEN -90 AND 90`),
    check("life_groups_lng_range", sql`${table.lng} IS NULL OR ${table.lng} BETWEEN -180 AND 180`),
  ],
);

// ---------------------------------------------------------------- media (testemunhos)

/** Testemunhos em vídeo ou texto. Só publica com termo de uso de imagem assinado. */
export const testimonies = pgTable(
  "testimonies",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    title: text("title").notNull(),
    personName: text("person_name"),
    kind: testimonyKind("kind").notNull(),
    mediaId: uuid("media_id"),
    body: text("body"),
    imageConsentMediaId: uuid("image_consent_media_id"),
    consentSignedAt: timestampTz("consent_signed_at"),
    position: integer("position").notNull().default(0),
    ...publication,
    ...timestamps,
  },
  (table) => [
    moduleFk("testimonies_module_fk", table),
    mediaFk("testimonies_media_fk", table.tenantId, table.mediaId),
    mediaFk("testimonies_consent_fk", table.tenantId, table.imageConsentMediaId),
    index("testimonies_module_position_idx").on(
      table.tenantId,
      table.tenantModuleId,
      table.position,
    ),
    check(
      "testimonies_kind_content",
      sql`(${table.kind} = 'video' AND ${table.mediaId} IS NOT NULL) OR (${table.kind} = 'text' AND ${table.body} IS NOT NULL)`,
    ),
    check(
      "testimonies_consent_to_publish",
      sql`${table.status} <> 'published' OR ${table.consentSignedAt} IS NOT NULL`,
    ),
    publishWindowCheck("testimonies_publish_window", table.publishFrom, table.publishUntil),
  ],
);

// ---------------------------------------------------------------- qrcodes

/** Links exibidos como QR Code (Redes sociais, contatos). */
export const qrLinks = pgTable(
  "qr_links",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    label: text("label").notNull(),
    kind: qrLinkKind("kind").notNull(),
    value: text("value").notNull(),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    moduleFk("qr_links_module_fk", table),
    index("qr_links_module_position_idx").on(table.tenantId, table.tenantModuleId, table.position),
  ],
);

/**
 * Chaves Pix (Dízimos e ofertas). O QR Code é gerado no próprio totem (BR Code),
 * por isso nome e cidade respeitam os limites do padrão do Banco Central.
 */
export const pixKeys = pgTable(
  "pix_keys",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    label: text("label").notNull(),
    keyType: pixKeyType("key_type").notNull(),
    keyValue: text("key_value").notNull(),
    receiverName: text("receiver_name").notNull(),
    receiverCity: text("receiver_city").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    moduleFk("pix_keys_module_fk", table),
    index("pix_keys_module_position_idx").on(table.tenantId, table.tenantModuleId, table.position),
    check("pix_keys_receiver_name_len", sql`char_length(${table.receiverName}) BETWEEN 1 AND 25`),
    check("pix_keys_receiver_city_len", sql`char_length(${table.receiverCity}) BETWEEN 1 AND 15`),
    check("pix_keys_key_value_len", sql`char_length(${table.keyValue}) BETWEEN 1 AND 77`),
  ],
);

// ---------------------------------------------------------------- stand-by

/** Slides do modo descanso. Somam-se aos itens com show_in_standby. */
export const standbySlides = pgTable(
  "standby_slides",
  {
    id: primaryId(),
    tenantId: tenantColumn(),
    title: text("title").notNull(),
    mediaId: uuid("media_id").notNull(),
    durationS: smallint("duration_s").notNull().default(10),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(true),
    publishFrom: timestampTz("publish_from"),
    publishUntil: timestampTz("publish_until"),
    ...timestamps,
  },
  (table) => [
    mediaFk("standby_slides_media_fk", table.tenantId, table.mediaId),
    index("standby_slides_tenant_position_idx").on(table.tenantId, table.position),
    check("standby_slides_duration_range", sql`${table.durationS} BETWEEN 3 AND 120`),
    publishWindowCheck("standby_slides_publish_window", table.publishFrom, table.publishUntil),
  ],
);

// ---------------------------------------------------------------- ajustes do totem

/**
 * Ajustes do totem que a própria igreja decide (a tabela tenants só a plataforma altera).
 * Sem linha = valores padrão (horizontal).
 */
export const kioskSettings = pgTable("kiosk_settings", {
  tenantId: uuid("tenant_id")
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  orientation: kioskOrientation("orientation").notNull().default("landscape"),
  ...timestamps,
});
