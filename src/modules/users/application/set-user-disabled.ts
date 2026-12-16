import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { keepsASuperAdmin, otherUser } from "./guards";

/** Desativa (encerra as sessões e bloqueia o login) ou reativa uma conta. */
export function makeSetUserDisabled({ users }: { users: UserAdminRepository }) {
  return async function setUserDisabled(actor: Actor, userId: string, disabled: boolean): Promise<Result<void, DomainError>> {
    const user = await otherUser(users, actor, userId);
    if (!user.ok) return user;
    if (disabled && !(await keepsASuperAdmin(users, actor, user.value))) return err(UserErrors.lastSuperAdmin());
    await users.setDisabled(actor, userId, disabled);
    return ok(undefined);
  };
}
