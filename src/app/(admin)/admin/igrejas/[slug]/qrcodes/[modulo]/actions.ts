"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { LINK_KINDS, PIX_KEY_TYPES } from "@/modules/content/domain/qrcodes";

export type QrActionResult = { ok: true } | { ok: false; message: string; field?: string };

const slugSchema = z.string().min(1).max(80);
const idSchema = z.uuid();
const entitySchema = z.enum(["link", "pix"]);
const linkSchema = z.object({ label: z.string().max(400), kind: z.enum(LINK_KINDS), value: z.string().max(2000), active: z.boolean() });
const pixSchema = z.object({
  label: z.string().max(400),
  keyType: z.enum(PIX_KEY_TYPES),
  keyValue: z.string().max(400),
  receiverName: z.string().max(400),
  receiverCity: z.string().max(400),
  description: z.string().max(400).nullable(),
  active: z.boolean(),
});
const INVALID: QrActionResult = { ok: false, message: "Confira os campos e tente de novo." };

function done(result: { ok: true } | { ok: false; error: { message: string; field?: string } }): QrActionResult {
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}

const validId = (id: string | null) => id === null || idSchema.safeParse(id).success;

export async function saveLinkAction(slug: string, moduleSlug: string, id: string | null, input: unknown): Promise<QrActionResult> {
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success || !validId(id) || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  return done(await content.saveQrLink(access, moduleSlug, id, parsed.data));
}

export async function savePixAction(slug: string, moduleSlug: string, id: string | null, input: unknown): Promise<QrActionResult> {
  const parsed = pixSchema.safeParse(input);
  if (!parsed.success || !validId(id) || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  return done(await content.savePixKey(access, moduleSlug, id, parsed.data));
}

export async function deleteEntryAction(slug: string, moduleSlug: string, entity: string, id: string): Promise<QrActionResult> {
  const parsed = entitySchema.safeParse(entity);
  if (!parsed.success || !idSchema.safeParse(id).success || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  return done(await content.deleteQrEntry(access, moduleSlug, parsed.data, id));
}

export async function moveEntryAction(slug: string, moduleSlug: string, entity: string, id: string, direction: string): Promise<QrActionResult> {
  const parsed = z.object({ entity: entitySchema, direction: z.enum(["up", "down"]) }).safeParse({ entity, direction });
  if (!parsed.success || !idSchema.safeParse(id).success || !slugSchema.safeParse(moduleSlug).success) return INVALID;
  const access = await requireChurchAccess(slug);
  return done(await content.moveQrEntry(access, moduleSlug, parsed.data.entity, id, parsed.data.direction));
}
