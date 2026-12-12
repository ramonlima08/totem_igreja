import { domainError } from "@/shared/kernel/errors";

import { MENU_SUBTITLE_MAX, MENU_TITLE_MAX } from "./menu";

export const ContentErrors = {
  forbidden: () => domainError("forbidden", "Você não tem permissão para fazer isso nesta igreja."),
  moduleNotFound: () => domainError("module_not_found", "Módulo não encontrado."),
  titleRequired: () => domainError("title_required", "Informe o nome do módulo.", "title"),
  titleTooLong: () => domainError("title_too_long", `O nome pode ter no máximo ${MENU_TITLE_MAX} caracteres.`, "title"),
  subtitleTooLong: () => domainError("subtitle_too_long", `A descrição pode ter no máximo ${MENU_SUBTITLE_MAX} caracteres.`, "subtitle"),
  cannotMove: () => domainError("cannot_move", "Este módulo já está na ponta do menu."),
};
