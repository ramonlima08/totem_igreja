import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeContent } from "./compose";

// Composition root do conteúdo da igreja.
export const content = composeContent(withDbContext);

export type { MenuModule, MoveDirection } from "./domain/menu";
export { MENU_SUBTITLE_MAX, MENU_TITLE_MAX, MODULE_TYPE_LABEL } from "./domain/menu";
export type { Schedule, ScheduleInput } from "./domain/schedule";
export type { ScheduleBoard } from "./application/list-schedules";
export type { ItemDetail, ItemInput, ItemStatus, ItemSummary } from "./domain/item";
export type { ItemBoard } from "./application/list-items";
export type { ItemEditor } from "./application/get-item";
export type { LifeGroup, LifeGroupInput } from "./domain/life-group";
export type { LifeGroupBoard } from "./application/life-groups";
