import { and, asc, eq, max } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { kioskSettings, media, standbySlides } from "@/db/schema";
import { DEFAULT_KIOSK_ORIENTATION, type KioskOrientation } from "@/shared/kernel/kiosk-orientation";

import type { StandbyRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";
import type { StandbySlide, StandbySlideInput } from "../domain/standby";

const POSITION_STEP = 10;

export class DrizzleStandbyRepository implements StandbyRepository {
  constructor(
    private readonly run: RunInContext,
    private readonly mediaUrl: (storageKey: string) => string,
  ) {}

  async getOrientation(scope: ContentScope): Promise<KioskOrientation> {
    const [row] = await this.run(scope, (tx) =>
      tx.select({ orientation: kioskSettings.orientation }).from(kioskSettings).where(eq(kioskSettings.tenantId, scope.tenantId)).limit(1),
    );
    return row?.orientation ?? DEFAULT_KIOSK_ORIENTATION;
  }

  async setOrientation(scope: ContentScope, orientation: KioskOrientation): Promise<void> {
    await this.run(scope, (tx) =>
      tx
        .insert(kioskSettings)
        .values({ tenantId: scope.tenantId, orientation })
        .onConflictDoUpdate({ target: kioskSettings.tenantId, set: { orientation } }),
    );
  }

  async list(scope: ContentScope): Promise<StandbySlide[]> {
    const rows = await this.run(scope, (tx) =>
      tx
        .select({
          id: standbySlides.id,
          title: standbySlides.title,
          durationS: standbySlides.durationS,
          active: standbySlides.active,
          mediaId: media.id,
          storageKey: media.storageKey,
        })
        .from(standbySlides)
        .innerJoin(media, and(eq(media.tenantId, standbySlides.tenantId), eq(media.id, standbySlides.mediaId)))
        .where(eq(standbySlides.tenantId, scope.tenantId))
        .orderBy(asc(standbySlides.position), asc(standbySlides.createdAt)),
    );
    return rows.map(({ mediaId, storageKey, ...slide }) => ({ ...slide, image: { id: mediaId, url: this.mediaUrl(storageKey) } }));
  }

  create(scope: ContentScope, input: StandbySlideInput): Promise<string> {
    return this.run(scope, async (tx) => {
      const [{ last }] = await tx.select({ last: max(standbySlides.position) }).from(standbySlides).where(eq(standbySlides.tenantId, scope.tenantId));
      const [row] = await tx
        .insert(standbySlides)
        .values({ ...input, tenantId: scope.tenantId, position: (last ?? 0) + POSITION_STEP })
        .returning({ id: standbySlides.id });
      return row.id;
    });
  }

  async update(scope: ContentScope, id: string, input: StandbySlideInput): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(standbySlides)
        .set(input)
        .where(and(eq(standbySlides.tenantId, scope.tenantId), eq(standbySlides.id, id)))
        .returning({ id: standbySlides.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, id: string): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .delete(standbySlides)
        .where(and(eq(standbySlides.tenantId, scope.tenantId), eq(standbySlides.id, id)))
        .returning({ id: standbySlides.id }),
    );
    return rows.length > 0;
  }

  reorder(scope: ContentScope, orderedIds: string[]): Promise<void> {
    return this.run(scope, async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(standbySlides)
          .set({ position: (index + 1) * POSITION_STEP })
          .where(and(eq(standbySlides.tenantId, scope.tenantId), eq(standbySlides.id, id)));
      }
    });
  }
}
