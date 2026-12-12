import "server-only";

import { createDbContext } from "./context";
import { db } from "./index";

export type { DbContext, RunInContext, Transaction } from "./context";

export const { withDbContext, withTenant, withPlatform } = createDbContext(db);
