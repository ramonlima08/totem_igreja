"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";

export type GroupActionResult = { ok: true } | { ok: false; message: string; field?: string };

const optionalText = z.string().max(400).nullable();
const groupSchema = z.object({
  name: z.string().max(400),
  neighborhood: optionalText,
  city: optionalText,
  address: optionalText,
  weekday: z.number().int(),
  startTime: z.string().max(5),
  audience: optionalText,
  hostName: optionalText,
  active: z.boolean(),
});
const idSchema = z.uuid();
const INVALID: GroupActionResult = { ok: false, message: "Confira os campos e tente de novo." };

export async function saveGroupAction(slug: string, id: string | null, input: unknown): Promise<GroupActionResult> {
  const parsed = groupSchema.safeParse(input);
  if (!parsed.success || (id !== null && !idSchema.safeParse(id).success)) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.saveLifeGroup(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}

export async function setGroupActiveAction(slug: string, id: string, active: boolean): Promise<GroupActionResult> {
  if (!idSchema.safeParse(id).success || typeof active !== "boolean") return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.setLifeGroupActive(access, id, active);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function deleteGroupAction(slug: string, id: string): Promise<GroupActionResult> {
  if (!idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.deleteLifeGroup(access, id);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
