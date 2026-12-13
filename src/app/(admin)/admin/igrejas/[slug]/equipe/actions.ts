"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { team } from "@/modules/team";
import { ASSIGNABLE_ROLES } from "@/modules/team/domain/team";

export type TeamActionResult =
  | { ok: true; temporaryPassword?: string | null; email?: string }
  | { ok: false; message: string; field?: string };

const idSchema = z.uuid();
const INVALID: TeamActionResult = { ok: false, message: "Confira os campos e tente de novo." };

const addSchema = z.object({
  email: z.string().max(320),
  name: z.string().max(300).nullable(),
  role: z.enum(ASSIGNABLE_ROLES),
});

export async function addMemberAction(slug: string, input: unknown): Promise<TeamActionResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await team.addMember(access, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true, temporaryPassword: result.value.temporaryPassword, email: parsed.data.email.trim().toLowerCase() };
}

export async function changeRoleAction(slug: string, userId: string, role: string): Promise<TeamActionResult> {
  const parsed = z.enum(ASSIGNABLE_ROLES).safeParse(role);
  if (!parsed.success || !idSchema.safeParse(userId).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await team.changeRole(access, userId, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function removeMemberAction(slug: string, userId: string): Promise<TeamActionResult> {
  if (!idSchema.safeParse(userId).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await team.removeMember(access, userId);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

const permissionsSchema = z
  .array(z.object({ moduleId: z.uuid(), canEditContent: z.boolean(), canViewInbox: z.boolean() }))
  .max(200);

export async function savePermissionsAction(slug: string, userId: string, input: unknown): Promise<TeamActionResult> {
  const parsed = permissionsSchema.safeParse(input);
  if (!parsed.success || !idSchema.safeParse(userId).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await team.savePermissions(access, userId, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
