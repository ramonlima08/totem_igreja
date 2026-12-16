import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { keepsASuperAdmin, otherUser } from "./guards";

/** Dá ou tira o acesso de super admin (nunca o próprio, nunca o último ativo). */
export function makeSetSuperAdmin({ users }: { users: UserAdminRepository }) {
  return async function setSuperAdmin(actor: Actor, userId: string, value: boolean): Promise<Result<void, DomainError>> {
    const user = await otherUser(users, actor, userId);
    if (!user.ok) return user;
    if (!value && !(await keepsASuperAdmin(users, actor, user.value))) return err(UserErrors.lastSuperAdmin());
    await users.setSuperAdmin(actor, userId, value);
    return ok(undefined);
  };
}
