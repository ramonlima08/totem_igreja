"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireSuperAdmin } from "@/lib/session";
import { users } from "@/modules/users";
import { MEMBER_ROLES, NAME_MAX, PASSWORD_MAX } from "@/modules/users/domain/user";
import type { DomainError } from "@/shared/kernel/errors";
import type { Result } from "@/shared/kernel/result";

export type UserActionResult =
  | { ok: true; userId?: string; temporaryPassword?: string | null }
  | { ok: false; message: string; field?: string };

const INVALID: UserActionResult = { ok: false, message: "Confira os campos e tente de novo." };
const idSchema = z.uuid();
const roleSchema = z.enum(MEMBER_ROLES);

async function actor() {
  const user = await requireSuperAdmin();
  return { userId: user.id, isSuperAdmin: user.isSuperAdmin };
}

function done<T>(result: Result<T, DomainError>, value?: UserActionResult): UserActionResult {
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return value ?? { ok: true };
}

const createSchema = z.object({
  name: z.string().max(NAME_MAX * 2),
  email: z.string().max(320),
  password: z.string().max(PASSWORD_MAX).nullable(),
  isSuperAdmin: z.boolean(),
  membership: z.object({ tenantId: z.uuid(), role: roleSchema }).nullable(),
});

export async function createUserAction(input: unknown): Promise<UserActionResult> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const result = await users.createUser(await actor(), parsed.data);
  if (!result.ok) return done(result);
  return { ok: true, userId: result.value.id, temporaryPassword: result.value.temporaryPassword };
}

const profileSchema = z.object({ name: z.string().max(NAME_MAX * 2), email: z.string().max(320) });

export async function updateUserAction(userId: string, input: unknown): Promise<UserActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success || !idSchema.safeParse(userId).success) return INVALID;
  return done(await users.updateUser(await actor(), userId, parsed.data));
}

export async function setSuperAdminAction(userId: string, value: boolean): Promise<UserActionResult> {
  if (!idSchema.safeParse(userId).success || typeof value !== "boolean") return INVALID;
  return done(await users.setSuperAdmin(await actor(), userId, value));
}

export async function setUserDisabledAction(userId: string, disabled: boolean): Promise<UserActionResult> {
  if (!idSchema.safeParse(userId).success || typeof disabled !== "boolean") return INVALID;
  return done(await users.setUserDisabled(await actor(), userId, disabled));
}

export async function resetPasswordAction(userId: string): Promise<UserActionResult> {
  if (!idSchema.safeParse(userId).success) return INVALID;
  const result = await users.resetPassword(await actor(), userId);
  if (!result.ok) return done(result);
  return { ok: true, temporaryPassword: result.value.temporaryPassword };
}

export async function deleteUserAction(userId: string): Promise<UserActionResult> {
  if (!idSchema.safeParse(userId).success) return INVALID;
  const result = await users.deleteUser(await actor(), userId);
  if (!result.ok) return done(result);
  redirect("/platform/usuarios?removido=1");
}

export async function addMembershipAction(userId: string, tenantId: string, role: string): Promise<UserActionResult> {
  const parsedRole = roleSchema.safeParse(role);
  if (!parsedRole.success || !idSchema.safeParse(userId).success) return INVALID;
  if (!idSchema.safeParse(tenantId).success) return { ok: false, message: "Escolha uma igreja.", field: "tenantId" };
  return done(await users.addMembership(await actor(), userId, tenantId, parsedRole.data));
}

export async function changeMembershipRoleAction(userId: string, tenantId: string, role: string): Promise<UserActionResult> {
  const parsedRole = roleSchema.safeParse(role);
  if (!parsedRole.success || !idSchema.safeParse(userId).success || !idSchema.safeParse(tenantId).success) return INVALID;
  return done(await users.changeMembershipRole(await actor(), userId, tenantId, parsedRole.data));
}

export async function removeMembershipAction(userId: string, tenantId: string): Promise<UserActionResult> {
  if (!idSchema.safeParse(userId).success || !idSchema.safeParse(tenantId).success) return INVALID;
  return done(await users.removeMembership(await actor(), userId, tenantId));
}
