import { domainError } from "@/shared/kernel/errors";

export const TeamErrors = {
  forbidden: () => domainError("forbidden", "Você não tem permissão para alterar a equipe."),
  forbiddenRole: () => domainError("forbidden_role", "Só o responsável pela igreja pode adicionar ou alterar administradores."),
  invalidEmail: () => domainError("invalid_email", "Informe um e-mail válido.", "email"),
  nameRequired: () =>
    domainError("name_required", "Este e-mail ainda não tem conta. Informe o nome da pessoa para criar o acesso.", "name"),
  nameTooLong: (max: number) => domainError("name_too_long", `Use no máximo ${max} caracteres.`, "name"),
  alreadyMember: () => domainError("already_member", "Esta pessoa já faz parte da equipe.", "email"),
  memberNotFound: () => domainError("member_not_found", "Pessoa não encontrada na equipe."),
  self: () => domainError("self", "Você não pode alterar o seu próprio acesso. Peça para outro administrador."),
  notEditor: () => domainError("not_editor", "Permissões por módulo valem só para editores; administradores já podem tudo."),
};
