import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeTenancy } from "./compose";

// Composition root do app: casos de uso ligados ao banco do servidor.
export const tenancy = composeTenancy(withDbContext);

export type { CreateTenantInput } from "./application/create-tenant";
export type { Actor } from "./domain/ports";
export type { MyTenant, Plan, TenantSummary } from "./domain/tenant";
export { slugify } from "./domain/slug";
export { MIN_PASSWORD_LENGTH } from "./domain/password-policy";
