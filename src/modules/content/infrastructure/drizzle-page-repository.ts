import { and, asc, eq, inArray, notInArray } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { pageSections, tenantModules } from "@/db/schema";

import { fromData, sectionData, type PageModule, type PageSection } from "../domain/page";
import type { PageRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;
const moduleColumns = { id: tenantModules.id, slug: tenantModules.slug, title: tenantModules.title };

export class DrizzlePageRepository implements PageRepository {
  constructor(private readonly run: RunInContext) {}

  listModules(scope: ContentScope): Promise<PageModule[]> {
    return this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "page")))
        .orderBy(asc(tenantModules.position)),
    );
  }

  async findModule(scope: ContentScope, moduleSlug: string): Promise<PageModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(
          and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "page"), eq(tenantModules.slug, moduleSlug)),
        )
        .limit(1),
    );
    return row ?? null;
  }

  async sections(scope: ContentScope, moduleId: string): Promise<PageSection[]> {
    const rows = await this.run(scope, (tx) =>
      tx
        .select()
        .from(pageSections)
        .where(and(eq(pageSections.tenantId, scope.tenantId), eq(pageSections.tenantModuleId, moduleId)))
        .orderBy(asc(pageSections.position)),
    );
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      ...fromData(row.kind, row.data),
      visible: row.status === "published",
    }));
  }

  save(scope: ContentScope, moduleId: string, sections: PageSection[]): Promise<boolean> {
    return this.run(scope, async (tx) => {
      const inModule = and(eq(pageSections.tenantId, scope.tenantId), eq(pageSections.tenantModuleId, moduleId));
      const keepIds = sections.map((section) => section.id).filter((id): id is string => id !== null);
      if (keepIds.length > 0) {
        const found = await tx.select({ id: pageSections.id }).from(pageSections).where(and(inModule, inArray(pageSections.id, keepIds)));
        if (found.length !== new Set(keepIds).size) return false;
      }
      await tx.delete(pageSections).where(keepIds.length > 0 ? and(inModule, notInArray(pageSections.id, keepIds)) : inModule);

      for (const [index, section] of sections.entries()) {
        const position = (index + 1) * POSITION_STEP;
        const status = section.visible ? ("published" as const) : ("draft" as const);
        if (section.kind === "image" && section.id) {
          await tx.update(pageSections).set({ position, status }).where(and(inModule, eq(pageSections.id, section.id)));
          continue;
        }
        const fields = { kind: section.kind, title: section.title, body: section.body, data: sectionData(section), position, status };
        if (section.id) await tx.update(pageSections).set(fields).where(and(inModule, eq(pageSections.id, section.id)));
        else await tx.insert(pageSections).values({ ...fields, tenantId: scope.tenantId, tenantModuleId: moduleId });
      }
      return true;
    });
  }
}
