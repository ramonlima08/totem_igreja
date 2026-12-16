import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import type { MemberRole } from "../domain/user";

/** Coloca o usuário na equipe de uma igreja com um papel. */
export function makeAddMembership({ users }: { users: UserAdminRepository }) {
  return async function addMembership(
    actor: Actor,
    userId: string,
    tenantId: string,
    role: MemberRole,
  ): Promise<Result<void, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    if (!(await users.find(actor, userId))) return err(UserErrors.notFound());
    if (!(await users.findTenant(actor, tenantId))) return err(UserErrors.tenantNotFound());
    if (!(await users.addMembership(actor, userId, tenantId, role))) return err(UserErrors.alreadyMember());
    return ok(undefined);
  };
}
