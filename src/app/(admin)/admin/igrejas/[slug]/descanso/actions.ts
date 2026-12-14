"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";

export type StandbyActionResult = { ok: true } | { ok: false; message: string; field?: string };

const slideSchema = z.object({
  title: z.string().max(300),
  mediaId: z.uuid(),
  durationS: z.number().int(),
  active: z.boolean(),
});
const idSchema = z.uuid();
const INVALID: StandbyActionResult = { ok: false, message: "Confira os campos e tente de novo." };

export async function setOrientationAction(slug: string, orientation: string): Promise<StandbyActionResult> {
  const access = await requireChurchAccess(slug);
  const result = await content.setKioskOrientation(access, orientation);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function saveSlideAction(slug: string, id: string | null, input: unknown): Promise<StandbyActionResult> {
  const parsed = slideSchema.safeParse(input);
  if (!parsed.success) {
    const missingImage = parsed.error.issues.some((issue) => issue.path[0] === "mediaId");
    return missingImage ? { ok: false, message: "Escolha a imagem da arte.", field: "image" } : INVALID;
  }
  if (id !== null && !idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.saveStandbySlide(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}

export async function deleteSlideAction(slug: string, id: string): Promise<StandbyActionResult> {
  if (!idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.deleteStandbySlide(access, id);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function moveSlideAction(slug: string, id: string, direction: string): Promise<StandbyActionResult> {
  const parsed = z.enum(["up", "down"]).safeParse(direction);
  if (!parsed.success || !idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.moveStandbySlide(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
