import { and, asc, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { schedules, tenantModules } from "@/db/schema";

import type { ScheduleRepository } from "../domain/ports";
import type { Schedule, ScheduleInput, ScheduleModule } from "../domain/schedule";

/** "19:30:00" → "19:30" */
const hhmm = (time: string | null) => (time ? time.slice(0, 5) : null);

export class DrizzleScheduleRepository implements ScheduleRepository {
  constructor(private readonly run: RunInContext) {}

  async findModule(tenantId: string, userId: string): Promise<ScheduleModule | null> {
    const [row] = await this.run({ tenantId, userId }, (tx) =>
      tx
        .select({ id: tenantModules.id, title: tenantModules.title })
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, tenantId), eq(tenantModules.moduleType, "schedule")))
        .orderBy(asc(tenantModules.position))
        .limit(1),
    );
    return row ?? null;
  }

  async list(tenantId: string, userId: string, moduleId: string): Promise<Schedule[]> {
    const rows = await this.run({ tenantId, userId }, (tx) =>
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
        })
        .from(schedules)
        .where(and(eq(schedules.tenantId, tenantId), eq(schedules.tenantModuleId, moduleId)))
        .orderBy(asc(schedules.weekday), asc(schedules.startTime), asc(schedules.title)),
    );
    return rows.map((row) => ({ ...row, startTime: hhmm(row.startTime)!, endTime: hhmm(row.endTime) }));
  }

  async create(tenantId: string, userId: string, moduleId: string, input: ScheduleInput): Promise<string> {
    const [row] = await this.run({ tenantId, userId }, (tx) =>
      tx.insert(schedules).values({ tenantId, tenantModuleId: moduleId, ...input }).returning({ id: schedules.id }),
    );
    return row.id;
  }

  async update(tenantId: string, userId: string, moduleId: string, id: string, input: ScheduleInput): Promise<boolean> {
    const rows = await this.run({ tenantId, userId }, (tx) =>
      tx
        .update(schedules)
        .set(input)
        .where(and(eq(schedules.tenantId, tenantId), eq(schedules.tenantModuleId, moduleId), eq(schedules.id, id)))
        .returning({ id: schedules.id }),
    );
    return rows.length > 0;
  }

  async remove(tenantId: string, userId: string, moduleId: string, id: string): Promise<boolean> {
    const rows = await this.run({ tenantId, userId }, (tx) =>
      tx
        .delete(schedules)
        .where(and(eq(schedules.tenantId, tenantId), eq(schedules.tenantModuleId, moduleId), eq(schedules.id, id)))
        .returning({ id: schedules.id }),
    );
    return rows.length > 0;
  }
}
