import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { Actor, TenantRepository } from "../domain/ports";

/** Abre uma igreja no painel: só para quem faz parte da equipe (ou super admin). */
export function makeGetChurchAccess({ tenants }: { tenants: TenantRepository }) {
  return function getChurchAccess(slug: string, actor: Actor): Promise<ChurchAccess | null> {
    return tenants.findAccess(slug, actor);
  };
}
