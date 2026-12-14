import { and, asc, eq, max } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { media, people, tenantModules } from "@/db/schema";

import type { Leader, LeaderInput } from "../domain/leader";
import type { ContentModule, LeaderRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;

export class DrizzleLeaderRepository implements LeaderRepository {
  constructor(
    private readonly run: RunInContext,
    private readonly mediaUrl: (storageKey: string) => string,
  ) {}

  async findModule(scope: ContentScope): Promise<ContentModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select({ id: tenantModules.id, slug: tenantModules.slug, title: tenantModules.title })
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "people")))
        .orderBy(asc(tenantModules.position))
        .limit(1),
    );
    return row ?? null;
  }

  async list(scope: ContentScope, moduleId: string): Promise<Leader[]> {
    const rows = await this.run(scope, (tx) =>
      tx
        .select({
          id: people.id,
          name: people.name,
          roleTitle: people.roleTitle,
          bio: people.bio,
          active: people.active,
          photoId: media.id,
          photoKey: media.storageKey,
        })
        .from(people)
        .leftJoin(media, and(eq(media.tenantId, people.tenantId), eq(media.id, people.photoMediaId)))
        .where(and(eq(people.tenantId, scope.tenantId), eq(people.tenantModuleId, moduleId)))
        .orderBy(asc(people.position), asc(people.name)),
    );
    return rows.map(({ photoId, photoKey, ...leader }) => ({
      ...leader,
      photo: photoId && photoKey ? { id: photoId, url: this.mediaUrl(photoKey) } : null,
    }));
  }

  create(scope: ContentScope, moduleId: string, input: LeaderInput): Promise<string> {
    return this.run(scope, async (tx) => {
      const [{ last }] = await tx
        .select({ last: max(people.position) })
        .from(people)
        .where(and(eq(people.tenantId, scope.tenantId), eq(people.tenantModuleId, moduleId)));
      const [row] = await tx
        .insert(people)
        .values({ ...input, tenantId: scope.tenantId, tenantModuleId: moduleId, position: (last ?? 0) + POSITION_STEP })
        .returning({ id: people.id });
      return row.id;
    });
  }

  async update(scope: ContentScope, moduleId: string, id: string, input: LeaderInput): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(people)
        .set(input)
        .where(and(eq(people.tenantId, scope.tenantId), eq(people.tenantModuleId, moduleId), eq(people.id, id)))
        .returning({ id: people.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, moduleId: string, id: string): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .delete(people)
        .where(and(eq(people.tenantId, scope.tenantId), eq(people.tenantModuleId, moduleId), eq(people.id, id)))
        .returning({ id: people.id }),
    );
    return rows.length > 0;
  }

  reorder(scope: ContentScope, moduleId: string, orderedIds: string[]): Promise<void> {
    return this.run(scope, async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(people)
          .set({ position: (index + 1) * POSITION_STEP })
          .where(and(eq(people.tenantId, scope.tenantId), eq(people.tenantModuleId, moduleId), eq(people.id, id)));
      }
    });
  }
}
