import type { MenuModule, MenuModulePatch } from "./menu";

export interface MenuRepository {
  /** Módulos da igreja na ordem do menu. */
  list(tenantId: string, userId: string): Promise<MenuModule[]>;
  /** Atualiza um módulo da igreja; false se ele não existe nessa igreja. */
  update(tenantId: string, userId: string, moduleId: string, patch: MenuModulePatch): Promise<boolean>;
  /** Grava a ordem do menu (ids na ordem desejada). */
  reorder(tenantId: string, userId: string, orderedIds: string[]): Promise<void>;
}
