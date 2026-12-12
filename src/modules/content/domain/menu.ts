import type { ModuleTypeKey } from "@/shared/kernel/module-types";

/** Um item do menu do totem (módulo da igreja). */
export type MenuModule = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  icon: string | null;
  moduleType: ModuleTypeKey;
  enabled: boolean;
  position: number;
};

export type MenuModulePatch = {
  title?: string;
  subtitle?: string | null;
  enabled?: boolean;
};

export type MoveDirection = "up" | "down";

export const MENU_TITLE_MAX = 40;
export const MENU_SUBTITLE_MAX = 60;

/** Nova ordem dos ids depois de mover um item uma casa para cima ou para baixo. */
export function moveInOrder(ids: string[], id: string, direction: MoveDirection): string[] | null {
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export const MODULE_TYPE_LABEL: Record<ModuleTypeKey, string> = {
  page: "Página",
  people: "Pessoas",
  schedule: "Horários",
  enrollable: "Inscrições",
  directory: "Diretório",
  form: "Formulário",
  qrcodes: "QR Codes",
  media: "Mídia",
};
