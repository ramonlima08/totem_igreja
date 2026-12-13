import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { ModulePermissions, ScheduleRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import type { Schedule, ScheduleModule } from "../domain/schedule";
import { mayEditModule } from "./content-guard";

export type ScheduleBoard = { module: ScheduleModule; schedules: Schedule[]; canEdit: boolean };

/** Cultos da igreja (para o painel). null se a igreja não tem módulo de horários. */
export function makeListSchedules({ schedules, permissions }: { schedules: ScheduleRepository; permissions: ModulePermissions }) {
  return async function listSchedules(access: ChurchAccess): Promise<ScheduleBoard | null> {
    const scheduleModule = await schedules.findModule(scopeOf(access));
    if (!scheduleModule) return null;
    const [list, canEdit] = await Promise.all([
      schedules.list(scopeOf(access), scheduleModule.id),
      mayEditModule(permissions, access, scheduleModule.id),
    ]);
    return { module: scheduleModule, schedules: list, canEdit };
  };
}
