import { canEditContent, type ChurchAccess } from "@/shared/kernel/church-access";

import type { ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";

/** Pode editar o conteúdo deste módulo? (só consulta permissões quando é editor) */
export async function mayEditModule(permissions: ModulePermissions, access: ChurchAccess, moduleId: string): Promise<boolean> {
  if (access.role !== "editor") return true;
  return canEditContent(access, await permissions.editorCanEdit(scopeOf(access), moduleId));
}
