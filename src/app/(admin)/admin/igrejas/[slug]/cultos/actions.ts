"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";

export type ScheduleActionResult = { ok: true } | { ok: false; message: string; field?: string };

const scheduleSchema = z.object({
  title: z.string().max(200),
  weekday: z.coerce.number().int(),
  startTime: z.string().max(5),
  endTime: z.string().max(5).nullable(),
  location: z.string().max(200).nullable(),
  description: z.string().max(400).nullable(),
  active: z.boolean(),
  coverMediaId: z.uuid().nullable(),
});

const idSchema = z.uuid();

export async function saveScheduleAction(slug: string, id: string | null, input: unknown): Promise<ScheduleActionResult> {
  const parsed = scheduleSchema.safeParse(input);
  if (!parsed.success || (id !== null && !idSchema.safeParse(id).success)) {
    return { ok: false, message: "Confira os campos e tente de novo." };
  }
  const access = await requireChurchAccess(slug);
  const result = await content.saveSchedule(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}

export async function deleteScheduleAction(slug: string, id: string): Promise<ScheduleActionResult> {
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Culto inválido." };
  const access = await requireChurchAccess(slug);
  const result = await content.deleteSchedule(access, id);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
