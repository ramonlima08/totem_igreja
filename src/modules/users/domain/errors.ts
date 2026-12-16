import { domainError } from "@/shared/kernel/errors";

import { MIN_PASSWORD_LENGTH, NAME_MAX, PASSWORD_MAX } from "./user";

export const UserErrors = {
  forbidden: () => domainError("forbidden", "Apenas administradores da plataforma gerenciam usuários."),
  notFound: () => domainError("user_not_found", "Usuário não encontrado."),
  nameRequired: () => domainError("name_required", "Informe o nome.", "name"),
  nameTooLong: () => domainError("name_too_long", `Use no máximo ${NAME_MAX} caracteres.`, "name"),
  invalidEmail: () => domainError("invalid_email", "Informe um e-mail válido.", "email"),
  emailTaken: () => domainError("email_taken", "Já existe um usuário com este e-mail.", "email"),
  weakPassword: () =>
    domainError("weak_password", `A senha precisa ter de ${MIN_PASSWORD_LENGTH} a ${PASSWORD_MAX} caracteres.`, "password"),
  self: () => domainError("self", "Você não pode alterar o seu próprio acesso. Peça para outro super admin."),
  selfPassword: () => domainError("self_password", "Para trocar a sua senha, use “Alterar senha” no menu."),
  lastSuperAdmin: () => domainError("last_super_admin", "A plataforma precisa de pelo menos um super admin ativo."),
  tenantNotFound: () => domainError("tenant_not_found", "Escolha uma igreja válida.", "tenantId"),
  alreadyMember: () => domainError("already_member", "Este usuário já faz parte desta igreja.", "tenantId"),
  membershipNotFound: () => domainError("membership_not_found", "Este usuário não faz parte desta igreja."),
  lastOwner: (tenantName: string) =>
    domainError(
      "last_owner",
      `${tenantName} ficaria sem responsável. Torne outra pessoa responsável antes.`,
    ),
};
