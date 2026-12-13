import type { RunInContext } from "@/db/context";

import { makeDeleteSchedule } from "./application/delete-schedule";
import { makeListMenu } from "./application/list-menu";
import { makeListSchedules } from "./application/list-schedules";
import { makeMoveMenuModule } from "./application/move-menu-module";
import { makeSaveSchedule } from "./application/save-schedule";
import { makeUpdateMenuModule } from "./application/update-menu-module";
import { DrizzleMenuRepository } from "./infrastructure/drizzle-menu-repository";
import { DrizzleModulePermissions } from "./infrastructure/drizzle-module-permissions";
import { DrizzleScheduleRepository } from "./infrastructure/drizzle-schedule-repository";

/** Casos de uso do conteúdo da igreja (o que o totem mostra). */
export function composeContent(run: RunInContext) {
  const menu = new DrizzleMenuRepository(run);
  const schedules = new DrizzleScheduleRepository(run);
  const permissions = new DrizzleModulePermissions(run);

  return {
    listMenu: makeListMenu({ menu }),
    updateMenuModule: makeUpdateMenuModule({ menu }),
    moveMenuModule: makeMoveMenuModule({ menu }),
    listSchedules: makeListSchedules({ schedules, permissions }),
    saveSchedule: makeSaveSchedule({ schedules, permissions }),
    deleteSchedule: makeDeleteSchedule({ schedules, permissions }),
  };
}
