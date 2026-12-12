/**
 * Falha esperada de negócio. `message` já vem em português para a interface;
 * `field` aponta o campo do formulário quando o erro é de um campo.
 */
export type DomainError = {
  code: string;
  message: string;
  field?: string;
};

export const domainError = (code: string, message: string, field?: string): DomainError => ({
  code,
  message,
  field,
});
