import type { ItemDetail, ItemStatus, ItemSummary, ItemWrite } from "./item";
import type { DirectoryModule, LifeGroup, LifeGroupOptions, LifeGroupWrite } from "./life-group";
import type { Leader, LeaderInput } from "./leader";
import type { MenuModule, MenuModulePatch } from "./menu";
import type { PageModule, PageSection } from "./page";
import type { PixKey, PixKeyInput, QrLink, QrLinkInput } from "./qrcodes";
import type { Schedule, ScheduleInput, ScheduleModule } from "./schedule";
import type { StandbySlide, StandbySlideInput } from "./standby";
import type { KioskOrientation } from "@/shared/kernel/kiosk-orientation";
import type { QrKind } from "@/shared/kernel/qr-kinds";
import type { ContentScope } from "./scope";

/** Módulo de conteúdo da igreja (o "dono" de uma lista de cultos, itens…). */
export type ContentModule = { id: string; slug: string; title: string };

export interface MenuRepository {
  /** Módulos da igreja na ordem do menu. */
  list(scope: ContentScope): Promise<MenuModule[]>;
  /** Atualiza um módulo da igreja; false se ele não existe nessa igreja. */
  update(scope: ContentScope, moduleId: string, patch: MenuModulePatch): Promise<boolean>;
  /** Grava a ordem do menu (ids na ordem desejada). */
  reorder(scope: ContentScope, orderedIds: string[]): Promise<void>;
}

export interface ModulePermissions {
  /** O editor tem permissão de editar o conteúdo deste módulo? */
  editorCanEdit(scope: ContentScope, moduleId: string): Promise<boolean>;
}

export interface ScheduleRepository {
  /** Primeiro módulo de horários da igreja (pela ordem do menu). */
  findModule(scope: ContentScope): Promise<ScheduleModule | null>;
  list(scope: ContentScope, moduleId: string): Promise<Schedule[]>;
  create(scope: ContentScope, moduleId: string, input: ScheduleInput): Promise<string>;
  /** false se o culto não existe nesse módulo da igreja. */
  update(scope: ContentScope, moduleId: string, id: string, input: ScheduleInput): Promise<boolean>;
  remove(scope: ContentScope, moduleId: string, id: string): Promise<boolean>;
}

export interface ItemRepository {
  /** Módulos de inscrição (Eventos, Batismo…) na ordem do menu. */
  listModules(scope: ContentScope): Promise<ContentModule[]>;
  findModule(scope: ContentScope, moduleSlug: string): Promise<ContentModule | null>;
  /** withEnrollments: conta as inscrições confirmadas (só quem pode ver a caixa de entrada). */
  list(scope: ContentScope, moduleId: string, withEnrollments: boolean): Promise<ItemSummary[]>;
  get(scope: ContentScope, moduleId: string, id: string): Promise<ItemDetail | null>;
  create(scope: ContentScope, moduleId: string, input: ItemWrite): Promise<string>;
  /** Grava o item e substitui as turmas. false se não existe nesse módulo. */
  update(scope: ContentScope, moduleId: string, id: string, input: ItemWrite): Promise<boolean>;
  setStatus(scope: ContentScope, moduleId: string, id: string, status: ItemStatus): Promise<boolean>;
  /** "has_enrollments" quando há inscrições ligadas ao item (o banco não deixa apagar). */
  remove(scope: ContentScope, moduleId: string, id: string): Promise<"removed" | "not_found" | "has_enrollments">;
}

export interface LifeGroupRepository {
  /** Primeiro módulo de grupos (tipo "directory") da igreja. */
  findModule(scope: ContentScope): Promise<DirectoryModule | null>;
  /** withInterest: conta os pedidos de "Quero participar" (só quem vê a caixa de entrada). */
  list(scope: ContentScope, moduleId: string, withInterest: boolean): Promise<LifeGroup[]>;
  options(scope: ContentScope): Promise<LifeGroupOptions>;
  create(scope: ContentScope, moduleId: string, input: LifeGroupWrite): Promise<string>;
  update(scope: ContentScope, moduleId: string, id: string, input: LifeGroupWrite): Promise<boolean>;
  setActive(scope: ContentScope, moduleId: string, id: string, active: boolean): Promise<boolean>;
  remove(scope: ContentScope, moduleId: string, id: string): Promise<"removed" | "not_found" | "has_contacts">;
}

export interface LeaderRepository {
  /** Primeiro módulo de liderança (tipo "people") da igreja. */
  findModule(scope: ContentScope): Promise<ContentModule | null>;
  list(scope: ContentScope, moduleId: string): Promise<Leader[]>;
  create(scope: ContentScope, moduleId: string, input: LeaderInput): Promise<string>;
  update(scope: ContentScope, moduleId: string, id: string, input: LeaderInput): Promise<boolean>;
  remove(scope: ContentScope, moduleId: string, id: string): Promise<boolean>;
  /** Grava a ordem (ids na ordem desejada). */
  reorder(scope: ContentScope, moduleId: string, orderedIds: string[]): Promise<void>;
}

export interface PageRepository {
  /** Módulos de página (tipo "page") na ordem do menu. */
  listModules(scope: ContentScope): Promise<PageModule[]>;
  findModule(scope: ContentScope, moduleSlug: string): Promise<PageModule | null>;
  sections(scope: ContentScope, moduleId: string): Promise<PageSection[]>;
  /**
   * Grava a página: atualiza os blocos com id, cria os sem id e apaga os que saíram, na
   * ordem recebida. false se algum id não é desta página (alguém mexeu ao mesmo tempo).
   */
  save(scope: ContentScope, moduleId: string, sections: PageSection[]): Promise<boolean>;
}

/** Lista de um módulo de QR Codes: links (redes sociais) ou chaves Pix. */
export type QrEntity = "link" | "pix";

/** Módulo de QR Codes com a sua variante: Pix (dízimos) ou links (redes sociais). */
export type QrModule = ContentModule & { qrKind: QrKind };

export interface QrRepository {
  /** Módulos de QR Codes (tipo "qrcodes") na ordem do menu. */
  listModules(scope: ContentScope): Promise<QrModule[]>;
  findModule(scope: ContentScope, moduleSlug: string): Promise<QrModule | null>;
  links(scope: ContentScope, moduleId: string): Promise<QrLink[]>;
  pixKeys(scope: ContentScope, moduleId: string): Promise<PixKey[]>;
  createLink(scope: ContentScope, moduleId: string, input: QrLinkInput): Promise<string>;
  updateLink(scope: ContentScope, moduleId: string, id: string, input: QrLinkInput): Promise<boolean>;
  createPixKey(scope: ContentScope, moduleId: string, input: PixKeyInput): Promise<string>;
  updatePixKey(scope: ContentScope, moduleId: string, id: string, input: PixKeyInput): Promise<boolean>;
  remove(scope: ContentScope, moduleId: string, entity: QrEntity, id: string): Promise<boolean>;
  /** Grava a ordem de uma das listas (ids na ordem desejada). */
  reorder(scope: ContentScope, moduleId: string, entity: QrEntity, orderedIds: string[]): Promise<void>;
}

export interface StandbyRepository {
  /** Orientação escolhida pela igreja (padrão: horizontal). */
  getOrientation(scope: ContentScope): Promise<KioskOrientation>;
  setOrientation(scope: ContentScope, orientation: KioskOrientation): Promise<void>;
  /** Artes na ordem do totem. */
  list(scope: ContentScope): Promise<StandbySlide[]>;
  create(scope: ContentScope, input: StandbySlideInput): Promise<string>;
  /** false se a arte não existe nessa igreja. */
  update(scope: ContentScope, id: string, input: StandbySlideInput): Promise<boolean>;
  remove(scope: ContentScope, id: string): Promise<boolean>;
  reorder(scope: ContentScope, orderedIds: string[]): Promise<void>;
}
