import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { SEARCH_MAX, type ManagedUser } from "../domain/user";

/** Todos os usuários da plataforma, com busca por nome ou e-mail. */
export function makeListUsers({ users }: { users: UserAdminRepository }) {
  return async function listUsers(actor: Actor, search?: string): Promise<Result<ManagedUser[], DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    const term = search?.trim().slice(0, SEARCH_MAX) || null;
    return ok(await users.list(actor, term));
  };
}
