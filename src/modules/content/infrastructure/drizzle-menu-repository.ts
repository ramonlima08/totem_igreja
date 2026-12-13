import { and, asc, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { tenantModules } from "@/db/schema";

import type { MenuModule, MenuModulePatch } from "../domain/menu";
import type { MenuRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;

export class DrizzleMenuRepository implements MenuRepository {
  constructor(private readonly run: RunInContext) {}

  list(scope: ContentScope): Promise<MenuModule[]> {
    return this.run(scope, (tx) =>
      tx
        .select({
          id: tenantModules.id,
          slug: tenantModules.slug,
          title: tenantModules.title,
          subtitle: tenantModules.subtitle,
          icon: tenantModules.icon,
          moduleType: tenantModules.moduleType,
          enabled: tenantModules.enabled,
          position: tenantModules.position,
        })
        .from(tenantModules)
        .where(eq(tenantModules.tenantId, scope.tenantId))
        .orderBy(asc(tenantModules.position), asc(tenantModules.title)),
    );
  }

  async update(scope: ContentScope, moduleId: string, patch: MenuModulePatch): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(tenantModules)
        .set(patch)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.id, moduleId)))
        .returning({ id: tenantModules.id }),
    );
    return rows.length > 0;
  }

  reorder(scope: ContentScope, orderedIds: string[]): Promise<void> {
    return this.run(scope, async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(tenantModules)
          .set({ position: (index + 1) * POSITION_STEP })
          .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.id, id)));
      }
    });
  }
}
