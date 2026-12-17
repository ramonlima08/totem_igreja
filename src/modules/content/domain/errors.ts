import { domainError } from "@/shared/kernel/errors";

import { MENU_SUBTITLE_MAX, MENU_TITLE_MAX } from "./menu";

export const ContentErrors = {
  forbidden: () => domainError("forbidden", "Você não tem permissão para fazer isso nesta igreja."),
  moduleNotFound: () => domainError("module_not_found", "Módulo não encontrado."),
  titleRequired: () => domainError("title_required", "Informe o nome do módulo.", "title"),
  titleTooLong: () => domainError("title_too_long", `O nome pode ter no máximo ${MENU_TITLE_MAX} caracteres.`, "title"),
  subtitleTooLong: () => domainError("subtitle_too_long", `A descrição pode ter no máximo ${MENU_SUBTITLE_MAX} caracteres.`, "subtitle"),
  cannotMove: () => domainError("cannot_move", "Este módulo já está na ponta do menu."),
  required: (field: string, message: string) => domainError("required", message, field),
  invalid: (field: string, message: string) => domainError("invalid", message, field),
  tooLong: (field: string, max: number) => domainError("too_long", `Use no máximo ${max} caracteres.`, field),
  noScheduleModule: () => domainError("no_schedule_module", "Esta igreja não tem um módulo de cultos."),
  scheduleNotFound: () => domainError("schedule_not_found", "Culto não encontrado."),
  noDirectoryModule: () => domainError("no_directory_module", "Esta igreja não tem um módulo de grupos de vida."),
  lifeGroupNotFound: () => domainError("life_group_not_found", "Grupo não encontrado."),
  lifeGroupHasContacts: () =>
    domainError(
      "life_group_has_contacts",
      "Este grupo já recebeu pedidos de participação e não pode ser excluído. Desative para tirá-lo do totem.",
    ),
  noPeopleModule: () => domainError("no_people_module", "Esta igreja não tem um módulo de liderança."),
  leaderNotFound: () => domainError("leader_not_found", "Pessoa não encontrada."),
  sectionNotFound: () => domainError("section_not_found", "Um dos blocos foi removido por outra pessoa. Recarregue a página."),
  qrEntryNotFound: () => domainError("qr_entry_not_found", "Item não encontrado. Recarregue a página."),
  wrongQrKind: (kind: "pix" | "links") =>
    domainError("wrong_qr_kind", kind === "pix" ? "Este módulo aceita só chaves Pix." : "Este módulo aceita só redes sociais e links."),
  standbySlideNotFound: () => domainError("standby_slide_not_found", "Arte não encontrada. Recarregue a página."),
  tooManyStandbySlides: (max: number) => domainError("too_many_standby_slides", `A tela de descanso aceita no máximo ${max} artes.`),
  invalidOrientation: () => domainError("invalid_orientation", "Escolha horizontal ou vertical."),
  contentModuleNotFound: () => domainError("content_module_not_found", "Módulo não encontrado."),
  itemNotFound: () => domainError("item_not_found", "Item não encontrado."),
  itemHasEnrollments: () =>
    domainError(
      "item_has_enrollments",
      "Este item já tem inscrições e não pode ser excluído. Arquive para tirá-lo do totem e manter as inscrições.",
    ),
};
