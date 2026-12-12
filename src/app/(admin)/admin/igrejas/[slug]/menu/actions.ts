"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { content, MENU_SUBTITLE_MAX, MENU_TITLE_MAX } from "@/modules/content";

export type MenuActionResult = { ok: true } | { ok: false; message: string; field?: string };

const idSchema = z.uuid();

export async function setModuleVisibility(slug: string, moduleId: string, enabled: boolean): Promise<MenuActionResult> {
  if (!idSchema.safeParse(moduleId).success) return { ok: false, message: "Módulo inválido." };
  const access = await requireChurchAccess(slug);
  const result = await content.updateMenuModule(access, moduleId, { enabled: Boolean(enabled) });
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

export async function moveModule(slug: string, moduleId: string, direction: "up" | "down"): Promise<MenuActionResult> {
  if (!idSchema.safeParse(moduleId).success || (direction !== "up" && direction !== "down")) {
    return { ok: false, message: "Movimento inválido." };
  }
  const access = await requireChurchAccess(slug);
  const result = await content.moveMenuModule(access, moduleId, direction);
  if (!result.ok) return { ok: false, message: result.error.message };
  refresh();
  return { ok: true };
}

const renameSchema = z.object({
  title: z.string().max(MENU_TITLE_MAX * 2),
  subtitle: z.string().max(MENU_SUBTITLE_MAX * 2),
});

export async function renameModule(slug: string, moduleId: string, title: string, subtitle: string): Promise<MenuActionResult> {
  const parsed = renameSchema.safeParse({ title, subtitle });
  if (!idSchema.safeParse(moduleId).success || !parsed.success) return { ok: false, message: "Dados inválidos." };
  const access = await requireChurchAccess(slug);
  const result = await content.updateMenuModule(access, moduleId, parsed.data);
  if (!result.ok) return { ok: false, message: result.error.message, field: result.error.field };
  refresh();
  return { ok: true };
}
