import { err, ok, type Result } from "@/shared/kernel/result";
import type { DomainError } from "@/shared/kernel/errors";

import { TenancyErrors } from "../domain/errors";
import type { Actor, TenantRepository } from "../domain/ports";
import type { TenantSummary } from "../domain/tenant";

/** Todas as igrejas da plataforma (só super admin). */
export function makeListTenants({ tenants }: { tenants: TenantRepository }) {
  return async function listTenants(actor: Actor): Promise<Result<TenantSummary[], DomainError>> {
    if (!actor.isSuperAdmin) return err(TenancyErrors.forbidden());
    return ok(await tenants.listAll(actor));
  };
}
