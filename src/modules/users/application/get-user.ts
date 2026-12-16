import type { Actor, UserAdminRepository } from "../domain/ports";
import type { ManagedUser, TenantOption } from "../domain/user";

export type UserDetail = { user: ManagedUser; tenants: TenantOption[]; isSelf: boolean };

/** Usuário com as igrejas disponíveis para vínculo; null se não existe ou quem pede não é super admin. */
export function makeGetUser({ users }: { users: UserAdminRepository }) {
  return async function getUser(actor: Actor, userId: string): Promise<UserDetail | null> {
    if (!actor.isSuperAdmin) return null;
    const [user, tenants] = await Promise.all([users.find(actor, userId), users.listTenants(actor)]);
    return user ? { user, tenants, isSelf: user.id === actor.userId } : null;
  };
}
