import type { ItemDetail, ItemStatus, ItemSummary, ItemWrite } from "./item";
import type { DirectoryModule, LifeGroup, LifeGroupOptions, LifeGroupWrite } from "./life-group";
import type { MenuModule, MenuModulePatch } from "./menu";
import type { Schedule, ScheduleInput, ScheduleModule } from "./schedule";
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
