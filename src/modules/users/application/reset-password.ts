import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, Credentials, UserAdminRepository } from "../domain/ports";

/**
 * Gera uma senha provisória, devolvida uma única vez para o super admin repassar (o sistema
 * não envia e-mail). As sessões abertas da pessoa são encerradas.
 */
export function makeResetPassword({ users, credentials }: { users: UserAdminRepository; credentials: Credentials }) {
  return async function resetPassword(actor: Actor, userId: string): Promise<Result<{ temporaryPassword: string }, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    if (userId === actor.userId) return err(UserErrors.selfPassword());
    if (!(await users.find(actor, userId))) return err(UserErrors.notFound());
    const temporaryPassword = credentials.generatePassword();
    await users.setPassword(actor, userId, await credentials.hash(temporaryPassword));
    return ok({ temporaryPassword });
  };
}
