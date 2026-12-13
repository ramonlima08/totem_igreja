import { canManageMenu, type ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { MENU_SUBTITLE_MAX, MENU_TITLE_MAX, type MenuModulePatch } from "../domain/menu";
import type { MenuRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";

/** Renomeia, descreve, mostra ou esconde um módulo do menu do totem. */
export function makeUpdateMenuModule({ menu }: { menu: MenuRepository }) {
  return async function updateMenuModule(
    access: ChurchAccess,
    moduleId: string,
    patch: MenuModulePatch,
  ): Promise<Result<void, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());

    const clean: MenuModulePatch = { ...patch };
    if (clean.title !== undefined) {
      clean.title = clean.title.trim();
      if (!clean.title) return err(ContentErrors.titleRequired());
      if (clean.title.length > MENU_TITLE_MAX) return err(ContentErrors.titleTooLong());
    }
    if (clean.subtitle !== undefined && clean.subtitle !== null) {
      clean.subtitle = clean.subtitle.trim() || null;
      if (clean.subtitle && clean.subtitle.length > MENU_SUBTITLE_MAX) return err(ContentErrors.subtitleTooLong());
    }

    const updated = await menu.update(scopeOf(access), moduleId, clean);
    return updated ? ok(undefined) : err(ContentErrors.moduleNotFound());
  };
}
