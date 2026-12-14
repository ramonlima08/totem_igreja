import { and, asc, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { media, schedules, tenantModules } from "@/db/schema";

import type { ScheduleRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";
import type { Schedule, ScheduleInput, ScheduleModule } from "../domain/schedule";

/** "19:30:00" → "19:30" */
const hhmm = (time: string | null) => (time ? time.slice(0, 5) : null);

export class DrizzleScheduleRepository implements ScheduleRepository {
  constructor(
    private readonly run: RunInContext,
    private readonly mediaUrl: (storageKey: string) => string,
  ) {}

  async findModule(scope: ContentScope): Promise<ScheduleModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select({ id: tenantModules.id, title: tenantModules.title })
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "schedule")))
        .orderBy(asc(tenantModules.position))
        .limit(1),
    );
    return row ?? null;
  }

  async list(scope: ContentScope, moduleId: string): Promise<Schedule[]> {
    const rows = await this.run(scope, (tx) =>
      tx
        .select({
          id: schedules.id,
          title: schedules.title,
          weekday: schedules.weekday,
          startTime: schedules.startTime,
          endTime: schedules.endTime,
          location: schedules.location,
          description: schedules.description,
          active: schedules.active,
          coverId: media.id,
          coverKey: media.storageKey,
        })
        .from(schedules)
        .leftJoin(media, and(eq(media.tenantId, schedules.tenantId), eq(media.id, schedules.coverMediaId)))
        .where(and(eq(schedules.tenantId, scope.tenantId), eq(schedules.tenantModuleId, moduleId)))
        .orderBy(asc(schedules.weekday), asc(schedules.startTime), asc(schedules.title)),
    );
    return rows.map(({ coverId, coverKey, ...row }) => ({
      ...row,
      startTime: hhmm(row.startTime)!,
      endTime: hhmm(row.endTime),
      cover: coverId && coverKey ? { id: coverId, url: this.mediaUrl(coverKey) } : null,
    }));
  }

  async create(scope: ContentScope, moduleId: string, input: ScheduleInput): Promise<string> {
    const [row] = await this.run(scope, (tx) =>
      tx.insert(schedules).values({ tenantId: scope.tenantId, tenantModuleId: moduleId, ...input }).returning({ id: schedules.id }),
    );
    return row.id;
  }

  async update(scope: ContentScope, moduleId: string, id: string, input: ScheduleInput): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(schedules)
        .set(input)
        .where(and(eq(schedules.tenantId, scope.tenantId), eq(schedules.tenantModuleId, moduleId), eq(schedules.id, id)))
        .returning({ id: schedules.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, moduleId: string, id: string): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .delete(schedules)
        .where(and(eq(schedules.tenantId, scope.tenantId), eq(schedules.tenantModuleId, moduleId), eq(schedules.id, id)))
        .returning({ id: schedules.id }),
    );
    return rows.length > 0;
  }
}
