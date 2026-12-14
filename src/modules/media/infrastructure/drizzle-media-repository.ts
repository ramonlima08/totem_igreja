import { and, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { media } from "@/db/schema";
import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { MediaRecord, MediaRepository, NewMediaRecord } from "../domain/ports";

export class DrizzleMediaRepository implements MediaRepository {
  constructor(private readonly run: RunInContext) {}

  async findBySha256(scope: ChurchScope, sha256: string): Promise<MediaRecord | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select({ id: media.id, storageKey: media.storageKey, width: media.width, height: media.height, sizeBytes: media.sizeBytes })
        .from(media)
        .where(and(eq(media.tenantId, scope.tenantId), eq(media.sha256, sha256)))
        .limit(1),
    );
    return row ? { ...row, width: row.width ?? 0, height: row.height ?? 0 } : null;
  }

  async create(scope: ChurchScope, record: NewMediaRecord): Promise<void> {
    await this.run(scope, (tx) => tx.insert(media).values({ ...record, tenantId: scope.tenantId }));
  }
}
