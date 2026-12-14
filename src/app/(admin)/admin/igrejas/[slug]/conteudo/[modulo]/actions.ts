"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { EVENT_THEMES } from "@/shared/kernel/event-themes";

export type ItemActionResult = { ok: true; id?: string } | { ok: false; message: string; field?: string };

const optionalText = (max: number) => z.string().max(max).nullable();

const itemSchema = z.object({
  title: z.string().max(300),
  summary: optionalText(400),
  description: optionalText(5000),
  location: optionalText(300),
  startsAt: optionalText(16),
  endsAt: optionalText(16),
  enrollmentOpen: z.boolean(),
  enrollmentUntil: optionalText(16),
  capacity: z.number().int().nullable(),
  showInStandby: z.boolean(),
  theme: z.enum(EVENT_THEMES),
  coverMediaId: z.uuid().nullable(),
  status: z.enum(["draft", "published", "archived"]),
  sessions: z
    .array(
      z.object({
        weekday: z.number().int().nullable(),
        startsOn: optionalText(10),
        startTime: z.string().max(5),
        endTime: optionalText(5),
        room: optionalText(200),
      }),
    )
    .max(100),
});

const slugSchema = z.string().min(1).max(80);
const idSchema = z.uuid();
const statusSchema = z.enum(["draft", "published", "archived"]);
const INVALID: ItemActionResult = { ok: false, message: "Confira os campos e tente de novo." };

export async function saveItemAction(slug: string, moduleSlug: string, id: string | null, input: unknown): Promise<ItemActionResult> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  if (id !== null && !idSchema.safeParse(id).success) return INVALID;

  const access = await requireChurchAccess(slug);
  const result = await content.saveItem(access, moduleSlug, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true, id: result.value };
}

export async function setItemStatusAction(slug: string, moduleSlug: string, id: string, status: string): Promise<ItemActionResult> {
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success || !idSchema.safeParse(id).success || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.setItemStatus(access, moduleSlug, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function deleteItemAction(slug: string, moduleSlug: string, id: string): Promise<ItemActionResult> {
  if (!idSchema.safeParse(id).success || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await content.deleteItem(access, moduleSlug, id);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
