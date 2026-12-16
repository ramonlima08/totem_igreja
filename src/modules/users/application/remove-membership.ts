import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { keepsAnOwner } from "./guards";

/** Tira o usuário da equipe de uma igreja (a conta continua existindo). */
export function makeRemoveMembership({ users }: { users: UserAdminRepository }) {
  return async function removeMembership(actor: Actor, userId: string, tenantId: string): Promise<Result<void, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    const user = await users.find(actor, userId);
    if (!user) return err(UserErrors.notFound());
    const owner = await keepsAnOwner(users, actor, user, tenantId);
    if (!owner.ok) return owner;
    await users.removeMembership(actor, userId, tenantId);
    return ok(undefined);
  };
}
