import { domainError } from "@/shared/kernel/errors";

export const InboxErrors = {
  notFound: () => domainError("not_found", "Mensagem não encontrada (ou você não tem acesso a ela)."),
  notEnrollment: () => domainError("not_enrollment", "Esta mensagem não é uma inscrição."),
  full: () => domainError("full", "As vagas deste item estão esgotadas. Aumente as vagas no item ou deixe na lista de espera."),
  noteRequired: () => domainError("note_required", "Escreva a anotação.", "note"),
  noteTooLong: (max: number) => domainError("note_too_long", `Use no máximo ${max} caracteres.`, "note"),
};
