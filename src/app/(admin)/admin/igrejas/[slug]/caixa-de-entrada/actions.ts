"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { inbox } from "@/modules/inbox";
import { ENROLLMENT_STATUSES, SUBMISSION_STATUSES } from "@/modules/inbox/domain/inbox";

export type InboxActionResult = { ok: true } | { ok: false; message: string };

const idSchema = z.uuid();
const INVALID: InboxActionResult = { ok: false, message: "Ação inválida. Recarregue a página." };

export async function setStatusAction(slug: string, id: string, status: string): Promise<InboxActionResult> {
  const parsed = z.enum(SUBMISSION_STATUSES).safeParse(status);
  if (!parsed.success || !idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await inbox.setSubmissionStatus(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function setEnrollmentAction(slug: string, id: string, status: string): Promise<InboxActionResult> {
  const parsed = z.enum(ENROLLMENT_STATUSES).safeParse(status);
  if (!parsed.success || !idSchema.safeParse(id).success) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await inbox.setEnrollmentStatus(access, id, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function addNoteAction(slug: string, id: string, text: string): Promise<InboxActionResult> {
  if (!idSchema.safeParse(id).success || typeof text !== "string" || text.length > 5000) return INVALID;
  const access = await requireChurchAccess(slug);
  const result = await inbox.addInboxNote(access, id, text);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}
