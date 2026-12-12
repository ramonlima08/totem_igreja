// Grupo 1 — plataforma e acesso: planos, igrejas (tenants) e membros da equipe.
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";

import { primaryId, timestamps } from "./_columns";
import { users } from "./auth";

export const tenantStatus = pgEnum("tenant_status", ["active", "suspended", "cancelled"]);
export const memberRole = pgEnum("member_role", ["owner", "admin", "editor"]);

export const plans = pgTable("plans", {
  id: primaryId(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  monthlyPrice: numeric("monthly_price", { precision: 10, scale: 2 }).notNull().default("0"),
  maxDevices: integer("max_devices").notNull().default(1),
  maxMessagesMonth: integer("max_messages_month").notNull().default(0),
  allowedModuleTypes: text("allowed_module_types").array().notNull().default(sql`'{}'::text[]`),
  ...timestamps,
});

/** Identidade visual da igreja aplicada sobre os tokens padrão do tema. */
export type TenantBranding = {
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  fontFamily?: string;
};

export const tenants = pgTable(
  "tenants",
  {
    id: primaryId(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    legalName: text("legal_name"),
    cnpj: text("cnpj"),
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "restrict" }),
    status: tenantStatus("status").notNull().default("active"),
    timezone: text("timezone").notNull().default("America/Sao_Paulo"),
    branding: jsonb("branding").$type<TenantBranding>().notNull().default({}),
    contentVersion: bigint("content_version", { mode: "number" }).notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("tenants_plan_id_idx").on(table.planId),
    check("tenants_slug_format", sql`${table.slug} ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'`),
  ],
);

export const tenantMembers = pgTable(
  "tenant_members",
  {
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("editor"),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.tenantId, table.userId] }),
    index("tenant_members_user_id_idx").on(table.userId),
  ],
);
