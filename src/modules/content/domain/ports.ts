import type { MenuModule, MenuModulePatch } from "./menu";
import type { Schedule, ScheduleInput, ScheduleModule } from "./schedule";

export interface MenuRepository {
  /** Módulos da igreja na ordem do menu. */
  list(tenantId: string, userId: string): Promise<MenuModule[]>;
  /** Atualiza um módulo da igreja; false se ele não existe nessa igreja. */
  update(tenantId: string, userId: string, moduleId: string, patch: MenuModulePatch): Promise<boolean>;
  /** Grava a ordem do menu (ids na ordem desejada). */
  reorder(tenantId: string, userId: string, orderedIds: string[]): Promise<void>;
}

export interface ModulePermissions {
  /** O editor tem permissão de editar o conteúdo deste módulo? */
  editorCanEdit(tenantId: string, userId: string, moduleId: string): Promise<boolean>;
}

export interface ScheduleRepository {
  /** Primeiro módulo de horários da igreja (pela ordem do menu). */
  findModule(tenantId: string, userId: string): Promise<ScheduleModule | null>;
  list(tenantId: string, userId: string, moduleId: string): Promise<Schedule[]>;
  create(tenantId: string, userId: string, moduleId: string, input: ScheduleInput): Promise<string>;
  /** false se o culto não existe nesse módulo da igreja. */
  update(tenantId: string, userId: string, moduleId: string, id: string, input: ScheduleInput): Promise<boolean>;
  remove(tenantId: string, userId: string, moduleId: string, id: string): Promise<boolean>;
}
