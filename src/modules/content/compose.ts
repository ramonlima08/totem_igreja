import type { RunInContext } from "@/db/context";
import { QrCodeSvgRenderer } from "@/shared/infrastructure/qrcode-renderer";

import { makeDeleteSchedule } from "./application/delete-schedule";
import { makeGetItem } from "./application/get-item";
import { makeDeleteLeader, makeLeadersTitle, makeListLeaders, makeMoveLeader, makeSaveLeader } from "./application/leaders";
import {
  makeDeleteLifeGroup,
  makeLifeGroupsTitle,
  makeListLifeGroups,
  makeSaveLifeGroup,
  makeSetLifeGroupActive,
} from "./application/life-groups";
import { makeListItemModules, makeListItems } from "./application/list-items";
import { makeListMenu } from "./application/list-menu";
import { makeListSchedules } from "./application/list-schedules";
import { makeMoveMenuModule } from "./application/move-menu-module";
import { makeGetPage, makeListPageModules, makeSavePage } from "./application/pages";
import { makeDeleteQrEntry, makeGetQrBoard, makeListQrModules, makeMoveQrEntry, makeSavePixKey, makeSaveQrLink } from "./application/qrcodes";
import { makeDeleteItem, makeSaveItem, makeSetItemStatus } from "./application/save-item";
import { makeSaveSchedule } from "./application/save-schedule";
import {
  makeDeleteStandbySlide,
  makeGetKioskOrientation,
  makeGetStandbyBoard,
  makeMoveStandbySlide,
  makeSaveStandbySlide,
  makeSetKioskOrientation,
} from "./application/standby";
import { makeUpdateMenuModule } from "./application/update-menu-module";
import { DrizzleItemRepository } from "./infrastructure/drizzle-item-repository";
import { DrizzleLeaderRepository } from "./infrastructure/drizzle-leader-repository";
import { DrizzleLifeGroupRepository } from "./infrastructure/drizzle-life-group-repository";
import { DrizzleMenuRepository } from "./infrastructure/drizzle-menu-repository";
import { DrizzlePageRepository } from "./infrastructure/drizzle-page-repository";
import { DrizzleQrRepository } from "./infrastructure/drizzle-qr-repository";
import { DrizzleModulePermissions } from "./infrastructure/drizzle-module-permissions";
import { DrizzleScheduleRepository } from "./infrastructure/drizzle-schedule-repository";
import { DrizzleStandbyRepository } from "./infrastructure/drizzle-standby-repository";

/** Casos de uso do conteúdo da igreja (o que o totem mostra). */
export function composeContent(run: RunInContext, mediaUrl: (storageKey: string) => string) {
  const menu = new DrizzleMenuRepository(run);
  const schedules = new DrizzleScheduleRepository(run, mediaUrl);
  const items = new DrizzleItemRepository(run, mediaUrl);
  const groups = new DrizzleLifeGroupRepository(run);
  const leaders = new DrizzleLeaderRepository(run, mediaUrl);
  const pages = new DrizzlePageRepository(run);
  const qr = new DrizzleQrRepository(run);
  const permissions = new DrizzleModulePermissions(run);
  const standby = new DrizzleStandbyRepository(run, mediaUrl);

  return {
    listMenu: makeListMenu({ menu }),
    updateMenuModule: makeUpdateMenuModule({ menu }),
    moveMenuModule: makeMoveMenuModule({ menu }),
    listSchedules: makeListSchedules({ schedules, permissions }),
    saveSchedule: makeSaveSchedule({ schedules, permissions }),
    deleteSchedule: makeDeleteSchedule({ schedules, permissions }),
    listItemModules: makeListItemModules({ items }),
    listItems: makeListItems({ items, permissions }),
    getItem: makeGetItem({ items, permissions }),
    saveItem: makeSaveItem({ items, permissions }),
    setItemStatus: makeSetItemStatus({ items, permissions }),
    deleteItem: makeDeleteItem({ items, permissions }),
    lifeGroupsTitle: makeLifeGroupsTitle({ groups }),
    listLifeGroups: makeListLifeGroups({ groups, permissions }),
    saveLifeGroup: makeSaveLifeGroup({ groups, permissions }),
    setLifeGroupActive: makeSetLifeGroupActive({ groups, permissions }),
    deleteLifeGroup: makeDeleteLifeGroup({ groups, permissions }),
    leadersTitle: makeLeadersTitle({ leaders }),
    listLeaders: makeListLeaders({ leaders, permissions }),
    saveLeader: makeSaveLeader({ leaders, permissions }),
    deleteLeader: makeDeleteLeader({ leaders, permissions }),
    moveLeader: makeMoveLeader({ leaders, permissions }),
    listPageModules: makeListPageModules({ pages }),
    getPage: makeGetPage({ pages, permissions }),
    savePage: makeSavePage({ pages, permissions }),
    listQrModules: makeListQrModules({ qr }),
    getQrBoard: makeGetQrBoard({ qr, permissions, renderer: new QrCodeSvgRenderer() }),
    saveQrLink: makeSaveQrLink({ qr, permissions }),
    savePixKey: makeSavePixKey({ qr, permissions }),
    deleteQrEntry: makeDeleteQrEntry({ qr, permissions }),
    moveQrEntry: makeMoveQrEntry({ qr, permissions }),
    getStandbyBoard: makeGetStandbyBoard({ standby }),
    getKioskOrientation: makeGetKioskOrientation({ standby }),
    setKioskOrientation: makeSetKioskOrientation({ standby }),
    saveStandbySlide: makeSaveStandbySlide({ standby }),
    deleteStandbySlide: makeDeleteStandbySlide({ standby }),
    moveStandbySlide: makeMoveStandbySlide({ standby }),
  };
}
