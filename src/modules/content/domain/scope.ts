import type { ChurchAccess } from "@/shared/kernel/church-access";

/**
 * Contexto de banco de uma operação do painel: a igreja, quem age e se é a plataforma
 * (super admin vê, por exemplo, as inscrições de qualquer igreja).
 */
export type ContentScope = { tenantId: string; userId: string; platform: boolean };

export const scopeOf = (access: ChurchAccess): ContentScope => ({
  tenantId: access.tenant.id,
  userId: access.userId,
  platform: access.role === "platform",
});
