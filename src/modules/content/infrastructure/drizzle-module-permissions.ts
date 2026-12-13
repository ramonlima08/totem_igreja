import { and, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { memberModulePermissions } from "@/db/schema";

import type { ModulePermissions } from "../domain/ports";

export class DrizzleModulePermissions implements ModulePermissions {
  constructor(private readonly run: RunInContext) {}

  async editorCanEdit(tenantId: string, userId: string, moduleId: string): Promise<boolean> {
    const [row] = await this.run({ tenantId, userId }, (tx) =>
      tx
        .select({ canEdit: memberModulePermissions.canEditContent })
        .from(memberModulePermissions)
        .where(
          and(
            eq(memberModulePermissions.tenantId, tenantId),
            eq(memberModulePermissions.userId, userId),
            eq(memberModulePermissions.tenantModuleId, moduleId),
          ),
        )
        .limit(1),
    );
    return Boolean(row?.canEdit);
  }
}
