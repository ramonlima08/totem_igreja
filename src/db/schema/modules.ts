// Grupo 2 — módulos configuráveis: catálogo de tipos, módulos de cada igreja
// (itens do menu do totem) e permissões da equipe por módulo.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "./_columns";
import { tenantMembers, tenants } from "./platform";

/** Tipos de módulo suportados pelo totem. Cada um tem um "motor" de tela próprio. */
export const MODULE_TYPE_KEYS = [
  "page", // página de conteúdo: Nossa igreja, Fale conosco
  "people", // lista de pessoas: Liderança
  "schedule", // agenda recorrente: Cultos
  "enrollable", // itens com inscrição: Eventos, Batismo, Escola da Palavra, Ministérios
  "directory", // busca com filtros: Grupos de Vida
  "form", // formulário: Sou visitante, Pedidos de oração
  "qrcodes", // QR Codes: Dízimos e ofertas, Redes sociais
  "media", // mídia: Testemunhos
] as const;

export type ModuleTypeKey = (typeof MODULE_TYPE_KEYS)[number];

/** Campo de formulário configurável pela igreja (visitante, inscrição, oração…). */
export type FormField = {
  name: string;
  label: string;
  type: "text" | "phone" | "email" | "textarea" | "select" | "checkbox" | "date";
  required: boolean;
  options?: string[];
};

export type FormSchema = { fields: FormField[] };

export const moduleTypes = pgTable("module_types", {
  key: text("key").primaryKey().$type<ModuleTypeKey>(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  defaultConfig: jsonb("default_config").$type<Record<string, unknown>>().notNull().default({}),
  ...timestamps,
});

export const tenantModules = pgTable(
  "tenant_modules",
  {
    id: primaryId(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    moduleType: text("module_type")
      .$type<ModuleTypeKey>()
      .notNull()
      .references(() => moduleTypes.key, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    icon: text("icon"),
    position: integer("position").notNull().default(0),
    enabled: boolean("enabled").notNull().default(true),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    formSchema: jsonb("form_schema").$type<FormSchema>(),
    ...timestamps,
  },
  (table) => [
    unique("tenant_modules_tenant_slug_uq").on(table.tenantId, table.slug),
    // Alvo de FKs compostas: garante que filhos apontem para módulo da mesma igreja.
    unique("tenant_modules_tenant_id_id_uq").on(table.tenantId, table.id),
    index("tenant_modules_tenant_position_idx").on(table.tenantId, table.position),
    index("tenant_modules_module_type_idx").on(table.moduleType),
    check("tenant_modules_slug_format", sql`${table.slug} ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'`),
  ],
);

export const memberModulePermissions = pgTable(
  "member_module_permissions",
  {
    tenantId: uuid("tenant_id").notNull(),
    userId: uuid("user_id").notNull(),
    tenantModuleId: uuid("tenant_module_id").notNull(),
    canEditContent: boolean("can_edit_content").notNull().default(false),
    canViewInbox: boolean("can_view_inbox").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.tenantId, table.userId, table.tenantModuleId] }),
    foreignKey({
      name: "member_module_permissions_member_fk",
      columns: [table.tenantId, table.userId],
      foreignColumns: [tenantMembers.tenantId, tenantMembers.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "member_module_permissions_module_fk",
      columns: [table.tenantId, table.tenantModuleId],
      foreignColumns: [tenantModules.tenantId, tenantModules.id],
    }).onDelete("cascade"),
    index("member_module_permissions_module_idx").on(table.tenantId, table.tenantModuleId),
  ],
);
