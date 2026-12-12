import type { RunInContext } from "@/db/context";

import { makeCreateTenant } from "./application/create-tenant";
import { makeGetChurchAccess } from "./application/get-church-access";
import { makeListMyTenants } from "./application/list-my-tenants";
import { makeListPlans } from "./application/list-plans";
import { makeListTenants } from "./application/list-tenants";
import { BetterAuthPasswordHasher } from "./infrastructure/better-auth-password-hasher";
import { DrizzlePlanRepository } from "./infrastructure/drizzle-plan-repository";
import { DrizzleTenantRepository } from "./infrastructure/drizzle-tenant-repository";
import { DrizzleUserDirectory } from "./infrastructure/drizzle-user-directory";

/** Monta os casos de uso do módulo sobre um executor de transações com RLS. */
export function composeTenancy(run: RunInContext) {
  const tenants = new DrizzleTenantRepository(run);
  const plans = new DrizzlePlanRepository(run);
  const users = new DrizzleUserDirectory(run);
  const hasher = new BetterAuthPasswordHasher();

  return {
    createTenant: makeCreateTenant({ tenants, plans, users, hasher }),
    getChurchAccess: makeGetChurchAccess({ tenants }),
    listTenants: makeListTenants({ tenants }),
    listMyTenants: makeListMyTenants({ tenants }),
    listPlans: makeListPlans({ plans }),
  };
}
