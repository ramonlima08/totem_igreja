"use server";

import { z } from "zod";

import { kiosk } from "@/modules/kiosk";

export type SubmitResult = { ok: true } | { ok: false; message: string };

const submissionSchema = z.object({
  id: z.uuid(),
  moduleId: z.uuid(),
  itemId: z.uuid().optional(),
  lifeGroupId: z.uuid().optional(),
  data: z.record(z.string(), z.string().max(2000)),
  clientCreatedAt: z.iso.datetime(),
});

/** Envio do formulário do totem. A igreja é resolvida pelo endereço, nunca pelo que o aparelho diz. */
export async function submitKioskForm(slug: string, payload: unknown): Promise<SubmitResult> {
  const parsed = submissionSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Não foi possível enviar. Confira os campos e tente de novo." };

  const tenant = await kiosk.findTenant(slug);
  if (!tenant) return { ok: false, message: "Este totem não está ativo." };

  const result = await kiosk.submitForm(tenant.id, parsed.data);
  return result.ok ? { ok: true } : { ok: false, message: result.error.message };
}
