/** Papel na equipe da igreja. "platform" = super admin da plataforma atuando na igreja. */
export type ChurchRole = "platform" | "owner" | "admin" | "editor";

/** Igreja aberta no painel e o papel de quem está usando. Vem da sessão, nunca do formulário. */
export type ChurchAccess = {
  tenant: { id: string; slug: string; name: string };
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
