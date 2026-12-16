import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { keepsAnOwner, keepsASuperAdmin, otherUser } from "./guards";

/** Remove a conta de vez. Não deixa a plataforma sem super admin nem igreja sem responsável. */
export function makeDeleteUser({ users }: { users: UserAdminRepository }) {
  return async function deleteUser(actor: Actor, userId: string): Promise<Result<void, DomainError>> {
    const user = await otherUser(users, actor, userId);
    if (!user.ok) return user;
    if (!(await keepsASuperAdmin(users, actor, user.value))) return err(UserErrors.lastSuperAdmin());
    for (const membership of user.value.memberships) {
      const owner = await keepsAnOwner(users, actor, user.value, membership.tenantId);
      if (!owner.ok) return owner;
    }
    await users.delete(actor, userId);
    return ok(undefined);
  };
}
