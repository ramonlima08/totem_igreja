import { and, asc, count, eq, inArray, isNotNull, max, sql } from "drizzle-orm";

import type { RunInContext, Transaction } from "@/db/context";
import { PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from "@/db/errors";
import { lifeGroups, neighborhoods, submissions, tenantModules } from "@/db/schema";

import type { DirectoryModule, LifeGroup, LifeGroupOptions, LifeGroupWrite } from "../domain/life-group";
import type { LifeGroupRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;

/** "19:30:00" → "19:30" */
const hhmm = (time: string) => time.slice(0, 5);

/** Colunas do grupo (o bairro é gravado à parte, como neighborhood_id). */
const columnsOf = (input: LifeGroupWrite) => ({
  name: input.name,
  address: input.address,
  weekday: input.weekday,
  startTime: input.startTime,
  audience: input.audience,
  hostName: input.hostName,
  active: input.active,
});

export class DrizzleLifeGroupRepository implements LifeGroupRepository {
  constructor(private readonly run: RunInContext) {}

  async findModule(scope: ContentScope): Promise<DirectoryModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select({ id: tenantModules.id, title: tenantModules.title })
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "directory")))
        .orderBy(asc(tenantModules.position))
        .limit(1),
    );
    return row ?? null;
  }

  list(scope: ContentScope, moduleId: string, withInterest: boolean): Promise<LifeGroup[]> {
    return this.run(scope, async (tx) => {
      const rows = await tx
        .select({ group: lifeGroups, neighborhood: neighborhoods.name, city: neighborhoods.city })
        .from(lifeGroups)
        .leftJoin(
          neighborhoods,
          and(eq(neighborhoods.tenantId, lifeGroups.tenantId), eq(neighborhoods.id, lifeGroups.neighborhoodId)),
        )
        .where(and(eq(lifeGroups.tenantId, scope.tenantId), eq(lifeGroups.tenantModuleId, moduleId)))
        .orderBy(asc(lifeGroups.name));
      const ids = rows.map((row) => row.group.id);
      const interest =
        withInterest && ids.length > 0
          ? await tx
              .select({ groupId: submissions.lifeGroupId, total: count() })
              .from(submissions)
              .where(and(eq(submissions.tenantId, scope.tenantId), inArray(submissions.lifeGroupId, ids)))
              .groupBy(submissions.lifeGroupId)
          : [];
      const interestBy = new Map(interest.map((row) => [row.groupId, row.total]));

      return rows.map(({ group, neighborhood, city }) => ({
        id: group.id,
        name: group.name,
        neighborhood,
        city,
        address: group.address,
        weekday: group.weekday,
        startTime: hhmm(group.startTime),
        audience: group.audience,
        hostName: group.hostName,
        active: group.active,
        interested: withInterest ? (interestBy.get(group.id) ?? 0) : null,
      }));
    });
  }

  options(scope: ContentScope): Promise<LifeGroupOptions> {
    return this.run(scope, async (tx) => {
      const [places, audiences] = await Promise.all([
        tx
          .select({ name: neighborhoods.name, city: neighborhoods.city })
          .from(neighborhoods)
          .where(eq(neighborhoods.tenantId, scope.tenantId))
          .orderBy(asc(neighborhoods.name)),
        tx
          .selectDistinct({ audience: lifeGroups.audience })
          .from(lifeGroups)
          .where(and(eq(lifeGroups.tenantId, scope.tenantId), isNotNull(lifeGroups.audience)))
          .orderBy(asc(lifeGroups.audience)),
      ]);
      return { neighborhoods: places, audiences: audiences.map((row) => row.audience!) };
    });
  }

  create(scope: ContentScope, moduleId: string, input: LifeGroupWrite): Promise<string> {
    return this.run(scope, async (tx) => {
      const neighborhoodId = await this.neighborhoodId(tx, scope, input.neighborhood);
      const [{ last }] = await tx
        .select({ last: max(lifeGroups.position) })
        .from(lifeGroups)
        .where(and(eq(lifeGroups.tenantId, scope.tenantId), eq(lifeGroups.tenantModuleId, moduleId)));
      const [row] = await tx
        .insert(lifeGroups)
        .values({ ...columnsOf(input), neighborhoodId, tenantId: scope.tenantId, tenantModuleId: moduleId, position: (last ?? 0) + POSITION_STEP })
        .returning({ id: lifeGroups.id });
      return row.id;
    });
  }

  update(scope: ContentScope, moduleId: string, id: string, input: LifeGroupWrite): Promise<boolean> {
    return this.run(scope, async (tx) => {
      const neighborhoodId = await this.neighborhoodId(tx, scope, input.neighborhood);
      const rows = await tx
        .update(lifeGroups)
        .set({ ...columnsOf(input), neighborhoodId })
        .where(and(eq(lifeGroups.tenantId, scope.tenantId), eq(lifeGroups.tenantModuleId, moduleId), eq(lifeGroups.id, id)))
        .returning({ id: lifeGroups.id });
      return rows.length > 0;
    });
  }

  async setActive(scope: ContentScope, moduleId: string, id: string, active: boolean): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(lifeGroups)
        .set({ active })
        .where(and(eq(lifeGroups.tenantId, scope.tenantId), eq(lifeGroups.tenantModuleId, moduleId), eq(lifeGroups.id, id)))
        .returning({ id: lifeGroups.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, moduleId: string, id: string): Promise<"removed" | "not_found" | "has_contacts"> {
    try {
      const rows = await this.run(scope, (tx) =>
        tx
          .delete(lifeGroups)
          .where(and(eq(lifeGroups.tenantId, scope.tenantId), eq(lifeGroups.tenantModuleId, moduleId), eq(lifeGroups.id, id)))
          .returning({ id: lifeGroups.id }),
      );
      return rows.length > 0 ? "removed" : "not_found";
    } catch (error) {
      if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) return "has_contacts";
      throw error;
    }
  }

  /** Id do bairro (cidade + nome, sem diferenciar maiúsculas); cria se ainda não existe. */
  private async neighborhoodId(tx: Transaction, scope: ContentScope, place: LifeGroupWrite["neighborhood"]): Promise<string | null> {
    if (!place) return null;
    const find = () =>
      tx
        .select({ id: neighborhoods.id })
        .from(neighborhoods)
        .where(
          and(
            eq(neighborhoods.tenantId, scope.tenantId),
            sql`lower(${neighborhoods.city}) = lower(${place.city})`,
            sql`lower(${neighborhoods.name}) = lower(${place.name})`,
          ),
        )
        .limit(1);
    const [existing] = await find();
    if (existing) return existing.id;
    const [created] = await tx
      .insert(neighborhoods)
      .values({ tenantId: scope.tenantId, name: place.name, city: place.city })
      .onConflictDoNothing()
      .returning({ id: neighborhoods.id });
    if (created) return created.id;
    const [raced] = await find();
    return raced.id;
  }
}
