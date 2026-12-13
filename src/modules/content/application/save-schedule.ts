import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import type { ModulePermissions, ScheduleRepository } from "../domain/ports";
import { validateSchedule, type ScheduleInput } from "../domain/schedule";
import { mayEditModule } from "./content-guard";

/** Cria (sem id) ou atualiza (com id) um culto. Devolve o id. */
export function makeSaveSchedule({ schedules, permissions }: { schedules: ScheduleRepository; permissions: ModulePermissions }) {
  return async function saveSchedule(
    access: ChurchAccess,
    id: string | null,
    input: ScheduleInput,
  ): Promise<Result<string, DomainError>> {
    const scheduleModule = await schedules.findModule(access.tenant.id, access.userId);
    if (!scheduleModule) return err(ContentErrors.noScheduleModule());
    if (!(await mayEditModule(permissions, access, scheduleModule.id))) return err(ContentErrors.forbidden());

    const valid = validateSchedule(input);
    if (!valid.ok) return valid;

    if (!id) return ok(await schedules.create(access.tenant.id, access.userId, scheduleModule.id, valid.value));
    const updated = await schedules.update(access.tenant.id, access.userId, scheduleModule.id, id, valid.value);
    return updated ? ok(id) : err(ContentErrors.scheduleNotFound());
  };
}
