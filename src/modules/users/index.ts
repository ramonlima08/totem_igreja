import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeUsers } from "./compose";

// Composition root da gestão de usuários da plataforma.
export const users = composeUsers(withDbContext);

export type { CreateUserInput, CreatedUser } from "./application/create-user";
export type { UserDetail } from "./application/get-user";
export type { Actor } from "./domain/ports";
export type { ManagedUser, MemberRole, Membership, TenantOption } from "./domain/user";
