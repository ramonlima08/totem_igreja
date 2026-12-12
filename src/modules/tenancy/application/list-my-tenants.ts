import type { Actor, TenantRepository } from "../domain/ports";
import type { MyTenant } from "../domain/tenant";

/** Igrejas em que o usuário faz parte da equipe. */
export function makeListMyTenants({ tenants }: { tenants: TenantRepository }) {
  return function listMyTenants(actor: Actor): Promise<MyTenant[]> {
    return tenants.listForMember(actor.userId);
  };
}
