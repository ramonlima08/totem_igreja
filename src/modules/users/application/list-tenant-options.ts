import type { Actor, UserAdminRepository } from "../domain/ports";
import type { TenantOption } from "../domain/user";

/** Igrejas que podem receber um vínculo (vazio para quem não é super admin). */
export function makeListTenantOptions({ users }: { users: UserAdminRepository }) {
  return async function listTenantOptions(actor: Actor): Promise<TenantOption[]> {
    return actor.isSuperAdmin ? users.listTenants(actor) : [];
  };
}
