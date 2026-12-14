import "server-only";

import { withDbContext } from "@/db/tenant";
import { mediaUrl } from "@/modules/media";

import { composeContent } from "./compose";

// Composition root do conteúdo da igreja.
export const content = composeContent(withDbContext, mediaUrl);

export type { MenuModule, MoveDirection } from "./domain/menu";
export { MENU_SUBTITLE_MAX, MENU_TITLE_MAX, MODULE_TYPE_LABEL } from "./domain/menu";
export type { Schedule, ScheduleInput } from "./domain/schedule";
export type { ScheduleBoard } from "./application/list-schedules";
export type { ItemDetail, ItemInput, ItemStatus, ItemSummary } from "./domain/item";
export type { ItemBoard } from "./application/list-items";
export type { ItemEditor } from "./application/get-item";
export type { LifeGroup, LifeGroupInput } from "./domain/life-group";
export type { LifeGroupBoard } from "./application/life-groups";
export type { Leader, LeaderInput, LeaderPhoto } from "./domain/leader";
export type { LeaderBoard } from "./application/leaders";
export type { PageSection } from "./domain/page";
export type { PageBoard } from "./application/pages";
export type { QrBoard } from "./application/qrcodes";
export type { StandbyBoard } from "./application/standby";
export type { StandbySlide, StandbySlideInput } from "./domain/standby";
export type { ImageRef } from "./domain/image-ref";
