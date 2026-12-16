import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import type { MemberRole } from "../domain/user";
import { keepsAnOwner } from "./guards";

/** Troca o papel do usuário numa igreja (a igreja não pode ficar sem responsável). */
export function makeChangeMembershipRole({ users }: { users: UserAdminRepository }) {
  return async function changeMembershipRole(
    actor: Actor,
    userId: string,
    tenantId: string,
    role: MemberRole,
  ): Promise<Result<void, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    const user = await users.find(actor, userId);
    if (!user) return err(UserErrors.notFound());
    if (role !== "owner") {
      const owner = await keepsAnOwner(users, actor, user, tenantId);
      if (!owner.ok) return owner;
    } else if (!user.memberships.some((item) => item.tenantId === tenantId)) {
      return err(UserErrors.membershipNotFound());
    }
    await users.changeMembershipRole(actor, userId, tenantId, role);
    return ok(undefined);
  };
}
