import type { ModuleTypeKey } from "@/shared/kernel/module-types";

export type MemberRole = "owner" | "admin" | "editor";
/** Papéis que a tela de equipe pode atribuir (o responsável é definido no cadastro da igreja). */
export const ASSIGNABLE_ROLES = ["admin", "editor"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const ROLE_DESCRIPTION: Record<MemberRole, string> = {
  owner: "Responsável pela igreja: pode tudo.",
  admin: "Pode tudo no painel: menu, conteúdo, caixa de entrada e equipe.",
  editor: "Só edita os módulos e vê as caixas de entrada que você liberar.",
};

/** Permissão de um editor num módulo. */
export type ModulePermission = { moduleId: string; canEditContent: boolean; canViewInbox: boolean };

export type Member = {
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  permissions: ModulePermission[];
};

/** Módulo da igreja, para montar a tabela de permissões. */
export type TeamModule = { id: string; title: string; moduleType: ModuleTypeKey };

/** Tipos de módulo que recebem envios do totem (têm caixa de entrada). */
export const INBOX_MODULE_TYPES: readonly ModuleTypeKey[] = ["form", "enrollable", "directory"];

export const NAME_MAX = 80;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const isValidEmail = (email: string) => email.length <= 254 && EMAIL.test(email);
