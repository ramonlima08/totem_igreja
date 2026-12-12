import { domainError } from "@/shared/kernel/errors";

import { MIN_PASSWORD_LENGTH } from "./password-policy";

export const TenancyErrors = {
  forbidden: () =>
    domainError("forbidden", "Apenas administradores da plataforma podem cadastrar igrejas."),
  invalidSlug: () =>
    domainError(
      "invalid_slug",
      "Use só letras minúsculas, números e hífen (sem acentos ou espaços).",
      "slug",
    ),
  slugTaken: () => domainError("slug_taken", "Este endereço já está em uso por outra igreja.", "slug"),
  planNotFound: () => domainError("plan_not_found", "Escolha um plano válido.", "planId"),
  ownerNameRequired: () =>
    domainError("owner_name_required", "Informe o nome do responsável.", "ownerName"),
  weakPassword: () =>
    domainError(
      "weak_password",
      `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      "ownerPassword",
    ),
};
