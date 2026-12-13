import { and, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { memberModulePermissions } from "@/db/schema";

import type { ModulePermissions } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

export class DrizzleModulePermissions implements ModulePermissions {
  constructor(private readonly run: RunInContext) {}

  async editorCanEdit(scope: ContentScope, moduleId: string): Promise<boolean> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select({ canEdit: memberModulePermissions.canEditContent })
        .from(memberModulePermissions)
        .where(
          and(
            eq(memberModulePermissions.tenantId, scope.tenantId),
            eq(memberModulePermissions.userId, scope.userId),
            eq(memberModulePermissions.tenantModuleId, moduleId),
          ),
        )
        .limit(1),
    );
    return Boolean(row?.canEdit);
  }
}
