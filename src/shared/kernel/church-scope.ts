import type { ChurchAccess } from "./church-access";

/**
 * Contexto de banco de uma operação do painel: a igreja, quem age e se é a plataforma
 * (o super admin roda com a plataforma ligada; sem isso a RLS o bloquearia).
 */
export type ChurchScope = { tenantId: string; userId: string; platform: boolean };

export const scopeOf = (access: ChurchAccess): ChurchScope => ({
  tenantId: access.tenant.id,
  userId: access.userId,
  platform: access.role === "platform",
});
