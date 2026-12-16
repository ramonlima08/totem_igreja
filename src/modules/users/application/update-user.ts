import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { validProfile } from "./guards";

/** Altera nome e e-mail (o próprio super admin também pode). */
export function makeUpdateUser({ users }: { users: UserAdminRepository }) {
  return async function updateUser(
    actor: Actor,
    userId: string,
    input: { name: string; email: string },
  ): Promise<Result<void, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    const profile = validProfile(input);
    if (!profile.ok) return profile;
    if (!(await users.find(actor, userId))) return err(UserErrors.notFound());
    if (await users.emailTaken(actor, profile.value.email, userId)) return err(UserErrors.emailTaken());
    await users.updateProfile(actor, userId, profile.value);
    return ok(undefined);
  };
}
