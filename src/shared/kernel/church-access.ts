/** Papel na equipe da igreja. "platform" = super admin da plataforma atuando na igreja. */
export type ChurchRole = "platform" | "owner" | "admin" | "editor";

/** Igreja aberta no painel e o papel de quem está usando. Vem da sessão, nunca do formulário. */
export type ChurchAccess = {
  tenant: { id: string; slug: string; name: string; timezone: string };
  userId: string;
  role: ChurchRole;
};

export const CHURCH_ROLE_LABEL: Record<ChurchRole, string> = {
  platform: "Plataforma",
  owner: "Responsável",
  admin: "Administrador",
  editor: "Editor",
};

/** Organizar o menu do totem (ativar, renomear, ordenar): responsável e administradores. */
export function canManageMenu(access: ChurchAccess): boolean {
  return access.role !== "editor";
}

/**
 * Editar conteúdo de um módulo: responsável e administradores sempre; editor só com
 * permissão no módulo (member_module_permissions.can_edit_content).
 */
export function canEditContent(access: ChurchAccess, editorHasModulePermission: boolean): boolean {
  return access.role !== "editor" || editorHasModulePermission;
}

/** Ver e alterar a equipe: responsável, administradores e plataforma. */
export function canManageTeam(access: ChurchAccess): boolean {
  return access.role !== "editor";
}

/**
 * Quem pode mexer num membro com este papel: o responsável nunca é alterado por aqui;
 * administradores só são alterados pelo responsável ou pela plataforma.
 */
export function canManageMemberRole(access: ChurchAccess, targetRole: ChurchRole): boolean {
  if (!canManageTeam(access) || targetRole === "owner" || targetRole === "platform") return false;
  if (targetRole === "admin") return access.role === "owner" || access.role === "platform";
  return true;
}
