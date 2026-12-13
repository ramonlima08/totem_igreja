import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import type { ModulePermissions, ScheduleRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

/** Exclui um culto (para só tirar do totem, basta desativar). */
export function makeDeleteSchedule({ schedules, permissions }: { schedules: ScheduleRepository; permissions: ModulePermissions }) {
  return async function deleteSchedule(access: ChurchAccess, id: string): Promise<Result<void, DomainError>> {
    const scheduleModule = await schedules.findModule(scopeOf(access));
    if (!scheduleModule) return err(ContentErrors.noScheduleModule());
    if (!(await mayEditModule(permissions, access, scheduleModule.id))) return err(ContentErrors.forbidden());

    const removed = await schedules.remove(scopeOf(access), scheduleModule.id, id);
    return removed ? ok(undefined) : err(ContentErrors.scheduleNotFound());
  };
}
