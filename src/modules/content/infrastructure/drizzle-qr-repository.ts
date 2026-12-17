import { and, asc, eq, max } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { pixKeys, qrLinks, tenantModules } from "@/db/schema";
import { qrKindOf } from "@/shared/kernel/qr-kinds";

import type { QrEntity, QrModule, QrRepository } from "../domain/ports";
import type { PixKey, PixKeyInput, QrLink, QrLinkInput } from "../domain/qrcodes";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;
const moduleColumns = { id: tenantModules.id, slug: tenantModules.slug, title: tenantModules.title, config: tenantModules.config };
const toQrModule = ({ config, ...module }: { id: string; slug: string; title: string; config: Record<string, unknown> }): QrModule => ({
  ...module,
  qrKind: qrKindOf({ ...module, config }),
});
const tableOf = (entity: QrEntity) => (entity === "link" ? qrLinks : pixKeys);

export class DrizzleQrRepository implements QrRepository {
  constructor(private readonly run: RunInContext) {}

  async listModules(scope: ContentScope): Promise<QrModule[]> {
    const rows = await this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "qrcodes")))
        .orderBy(asc(tenantModules.position)),
    );
    return rows.map(toQrModule);
  }

  async findModule(scope: ContentScope, moduleSlug: string): Promise<QrModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(
          and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "qrcodes"), eq(tenantModules.slug, moduleSlug)),
        )
        .limit(1),
    );
    return row ? toQrModule(row) : null;
  }

  links(scope: ContentScope, moduleId: string): Promise<QrLink[]> {
    return this.run(scope, (tx) =>
      tx
        .select({ id: qrLinks.id, label: qrLinks.label, kind: qrLinks.kind, value: qrLinks.value, active: qrLinks.active })
        .from(qrLinks)
        .where(and(eq(qrLinks.tenantId, scope.tenantId), eq(qrLinks.tenantModuleId, moduleId)))
        .orderBy(asc(qrLinks.position), asc(qrLinks.label)),
    );
  }

  pixKeys(scope: ContentScope, moduleId: string): Promise<PixKey[]> {
    return this.run(scope, (tx) =>
      tx
        .select({
          id: pixKeys.id,
          label: pixKeys.label,
          keyType: pixKeys.keyType,
          keyValue: pixKeys.keyValue,
          receiverName: pixKeys.receiverName,
          receiverCity: pixKeys.receiverCity,
          description: pixKeys.description,
          active: pixKeys.active,
        })
        .from(pixKeys)
        .where(and(eq(pixKeys.tenantId, scope.tenantId), eq(pixKeys.tenantModuleId, moduleId)))
        .orderBy(asc(pixKeys.position), asc(pixKeys.label)),
    );
  }

  private nextPosition(scope: ContentScope, moduleId: string, entity: QrEntity) {
    const table = tableOf(entity);
    return this.run(scope, async (tx) => {
      const [{ last }] = await tx
        .select({ last: max(table.position) })
        .from(table)
        .where(and(eq(table.tenantId, scope.tenantId), eq(table.tenantModuleId, moduleId)));
      return (last ?? 0) + POSITION_STEP;
    });
  }

  async createLink(scope: ContentScope, moduleId: string, input: QrLinkInput): Promise<string> {
    const position = await this.nextPosition(scope, moduleId, "link");
    const [row] = await this.run(scope, (tx) =>
      tx.insert(qrLinks).values({ ...input, tenantId: scope.tenantId, tenantModuleId: moduleId, position }).returning({ id: qrLinks.id }),
    );
    return row.id;
  }

  async updateLink(scope: ContentScope, moduleId: string, id: string, input: QrLinkInput): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(qrLinks)
        .set(input)
        .where(and(eq(qrLinks.tenantId, scope.tenantId), eq(qrLinks.tenantModuleId, moduleId), eq(qrLinks.id, id)))
        .returning({ id: qrLinks.id }),
    );
    return rows.length > 0;
  }

  async createPixKey(scope: ContentScope, moduleId: string, input: PixKeyInput): Promise<string> {
    const position = await this.nextPosition(scope, moduleId, "pix");
    const [row] = await this.run(scope, (tx) =>
      tx
        .insert(pixKeys)
        .values({ ...input, tenantId: scope.tenantId, tenantModuleId: moduleId, position, updatedBy: scope.userId })
        .returning({ id: pixKeys.id }),
    );
    return row.id;
  }

  async updatePixKey(scope: ContentScope, moduleId: string, id: string, input: PixKeyInput): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(pixKeys)
        .set({ ...input, updatedBy: scope.userId })
        .where(and(eq(pixKeys.tenantId, scope.tenantId), eq(pixKeys.tenantModuleId, moduleId), eq(pixKeys.id, id)))
        .returning({ id: pixKeys.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, moduleId: string, entity: QrEntity, id: string): Promise<boolean> {
    const table = tableOf(entity);
    const rows = await this.run(scope, (tx) =>
      tx
        .delete(table)
        .where(and(eq(table.tenantId, scope.tenantId), eq(table.tenantModuleId, moduleId), eq(table.id, id)))
        .returning({ id: table.id }),
    );
    return rows.length > 0;
  }

  reorder(scope: ContentScope, moduleId: string, entity: QrEntity, orderedIds: string[]): Promise<void> {
    const table = tableOf(entity);
    return this.run(scope, async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(table)
          .set({ position: (index + 1) * POSITION_STEP })
          .where(and(eq(table.tenantId, scope.tenantId), eq(table.tenantModuleId, moduleId), eq(table.id, id)));
      }
    });
  }
}
