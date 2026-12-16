import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, Credentials, UserAdminRepository } from "../domain/ports";
import type { MemberRole } from "../domain/user";
import { validPassword, validProfile } from "./guards";

export type CreateUserInput = {
  name: string;
  email: string;
  /** Vazio: o sistema gera uma senha provisória. */
  password: string | null;
  isSuperAdmin: boolean;
  membership: { tenantId: string; role: MemberRole } | null;
};

export type CreatedUser = { id: string; temporaryPassword: string | null };

/** Cria a conta com login por e-mail e senha e, se pedido, o vínculo com uma igreja. */
export function makeCreateUser({ users, credentials }: { users: UserAdminRepository; credentials: Credentials }) {
  return async function createUser(actor: Actor, input: CreateUserInput): Promise<Result<CreatedUser, DomainError>> {
    if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
    const profile = validProfile(input);
    if (!profile.ok) return profile;
    if (input.password && !validPassword(input.password)) return err(UserErrors.weakPassword());
    if (await users.emailTaken(actor, profile.value.email)) return err(UserErrors.emailTaken());
    if (input.membership && !(await users.findTenant(actor, input.membership.tenantId))) {
      return err(UserErrors.tenantNotFound());
    }

    const temporaryPassword = input.password ? null : credentials.generatePassword();
    const id = await users.create(actor, {
      ...profile.value,
      passwordHash: await credentials.hash(input.password || temporaryPassword!),
      isSuperAdmin: input.isSuperAdmin,
      membership: input.membership,
    });
    return ok({ id, temporaryPassword });
  };
}
