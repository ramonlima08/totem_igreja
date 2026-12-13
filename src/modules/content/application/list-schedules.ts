import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { ModulePermissions, ScheduleRepository } from "../domain/ports";
import type { Schedule, ScheduleModule } from "../domain/schedule";
import { mayEditModule } from "./content-guard";

export type ScheduleBoard = { module: ScheduleModule; schedules: Schedule[]; canEdit: boolean };

/** Cultos da igreja (para o painel). null se a igreja não tem módulo de horários. */
export function makeListSchedules({ schedules, permissions }: { schedules: ScheduleRepository; permissions: ModulePermissions }) {
  return async function listSchedules(access: ChurchAccess): Promise<ScheduleBoard | null> {
    const scheduleModule = await schedules.findModule(access.tenant.id, access.userId);
    if (!scheduleModule) return null;
    const [list, canEdit] = await Promise.all([
      schedules.list(access.tenant.id, access.userId, scheduleModule.id),
      mayEditModule(permissions, access, scheduleModule.id),
    ]);
    return { module: scheduleModule, schedules: list, canEdit };
  };
}
