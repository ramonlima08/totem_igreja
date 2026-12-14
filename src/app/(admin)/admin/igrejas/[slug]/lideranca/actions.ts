"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";

export type LeaderActionResult = { ok: true } | { ok: false; message: string; field?: string };

const leaderSchema = z.object({
  name: z.string().max(400),
  roleTitle: z.string().max(400).nullable(),
  bio: z.string().max(3000).nullable(),
  active: z.boolean(),
  photoMediaId: z.uuid().nullable(),
});
const idSchema = z.uuid();
const INVALID: LeaderActionResult = { ok: false, message: "Confira os campos e tente de novo." };

export async function saveLeaderAction(slug: string, id: string | null, input: unknown): Promise<LeaderActionResult> {
  const parsed = leaderSchema.safeParse(input);
  if (!parsed.success || (id !== null && !idSchema.safeParse(id).success)) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.saveLeader(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}

export async function deleteLeaderAction(slug: string, id: string): Promise<LeaderActionResult> {
  if (!idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.deleteLeader(access, id);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function moveLeaderAction(slug: string, id: string, direction: string): Promise<LeaderActionResult> {
  const parsed = z.enum(["up", "down"]).safeParse(direction);
  if (!parsed.success || !idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.moveLeader(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
