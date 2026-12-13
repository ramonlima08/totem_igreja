"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";

export type PageActionResult = { ok: true } | { ok: false; message: string; field?: string };

const text = z.string().max(6000).nullable();
const sectionSchema = z.object({
  id: z.uuid().nullable(),
  kind: z.enum(["text", "quote", "values", "contact", "image"]),
  title: text,
  body: text,
  items: z.array(z.object({ title: z.string().max(400), text: z.string().max(1000) })).max(50),
  contact: z.object({ address: text, phone: text, whatsapp: text, email: text }),
  visible: z.boolean(),
});

export async function savePageAction(slug: string, moduleSlug: string, input: unknown): Promise<PageActionResult> {
  const parsed = z.array(sectionSchema).max(100).safeParse(input);
  if (!parsed.success || !z.string().min(1).max(80).safeParse(moduleSlug).success) {
    return { ok: false, message: "Confira os blocos e tente de novo." };
  }
  const access = await requireChurchAccess(slug);
  const result = await content.savePage(access, moduleSlug, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}
