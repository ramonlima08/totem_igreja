import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { UserErrors } from "../domain/errors";
import type { Actor, UserAdminRepository } from "../domain/ports";
import { isActive, isValidEmail, MIN_PASSWORD_LENGTH, NAME_MAX, normalizeEmail, PASSWORD_MAX, type ManagedUser } from "../domain/user";

/** Usuário que o super admin pode alterar (nunca ele mesmo). */
export async function otherUser(
  users: UserAdminRepository,
  actor: Actor,
  userId: string,
): Promise<Result<ManagedUser, DomainError>> {
  if (!actor.isSuperAdmin) return err(UserErrors.forbidden());
  if (userId === actor.userId) return err(UserErrors.self());
  const user = await users.find(actor, userId);
  return user ? ok(user) : err(UserErrors.notFound());
}

/** Tirar este usuário do ar não pode deixar a plataforma sem super admin ativo. */
export async function keepsASuperAdmin(users: UserAdminRepository, actor: Actor, user: ManagedUser): Promise<boolean> {
  if (!user.isSuperAdmin || !isActive(user)) return true;
  return (await users.countActiveSuperAdmins(actor)) > 1;
}

/** A igreja continua com responsável se este vínculo deixar de ser de dono. */
export async function keepsAnOwner(
  users: UserAdminRepository,
  actor: Actor,
  user: ManagedUser,
  tenantId: string,
): Promise<Result<void, DomainError>> {
  const membership = user.memberships.find((item) => item.tenantId === tenantId);
  if (!membership) return err(UserErrors.membershipNotFound());
  if (membership.role !== "owner" || (await users.countOwners(actor, tenantId)) > 1) return ok(undefined);
  return err(UserErrors.lastOwner(membership.tenantName));
}

export function validProfile(input: { name: string; email: string }): Result<{ name: string; email: string }, DomainError> {
  const name = input.name.trim();
  if (!name) return err(UserErrors.nameRequired());
  if (name.length > NAME_MAX) return err(UserErrors.nameTooLong());
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) return err(UserErrors.invalidEmail());
  return ok({ name, email });
}

export const validPassword = (password: string) => password.length >= MIN_PASSWORD_LENGTH && password.length <= PASSWORD_MAX;
