import { canManageMemberRole, canManageTeam, type ChurchAccess } from "@/shared/kernel/church-access";
import { scopeOf } from "@/shared/kernel/church-scope";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { TeamErrors } from "../domain/errors";
import type { Credentials, TeamRepository } from "../domain/ports";
import {
  INBOX_MODULE_TYPES,
  isValidEmail,
  NAME_MAX,
  normalizeEmail,
  type AssignableRole,
  type Member,
  type ModulePermission,
  type TeamModule,
} from "../domain/team";

type Deps = { team: TeamRepository; credentials: Credentials };

export type TeamBoard = { members: Member[]; modules: TeamModule[]; canManage: boolean };

/** Equipe da igreja. Editores não veem a equipe (null). */
export function makeListTeam({ team }: Deps) {
  return async function listTeam(access: ChurchAccess): Promise<TeamBoard | null> {
    if (!canManageTeam(access)) return null;
    const scope = scopeOf(access);
    const [members, modules] = await Promise.all([team.list(scope), team.listModules(scope)]);
    return { members, modules, canManage: true };
  };
}

export type AddMemberResult = { userId: string; created: boolean; temporaryPassword: string | null };

/**
 * Adiciona alguém pelo e-mail. Sem conta, cria a conta com uma senha provisória, devolvida
 * uma única vez para quem adicionou repassar (o sistema não envia e-mail).
 */
export function makeAddMember({ team, credentials }: Deps) {
  return async function addMember(
    access: ChurchAccess,
    input: { email: string; name: string | null; role: AssignableRole },
  ): Promise<Result<AddMemberResult, DomainError>> {
    if (!canManageTeam(access)) return err(TeamErrors.forbidden());
    if (!canManageMemberRole(access, input.role)) return err(TeamErrors.forbiddenRole());

    const email = normalizeEmail(input.email);
    if (!isValidEmail(email)) return err(TeamErrors.invalidEmail());
    const scope = scopeOf(access);

    let userId = await team.findUserIdByEmail(email);
    let temporaryPassword: string | null = null;
    if (!userId) {
      const name = input.name?.trim() ?? "";
      if (!name) return err(TeamErrors.nameRequired());
      if (name.length > NAME_MAX) return err(TeamErrors.nameTooLong(NAME_MAX));
      temporaryPassword = credentials.generatePassword();
      userId = await team.createUser(scope, { name, email, passwordHash: await credentials.hash(temporaryPassword) });
    }

    const added = await team.addMember(scope, userId, input.role);
    if (!added) return err(TeamErrors.alreadyMember());
    return ok({ userId, created: temporaryPassword !== null, temporaryPassword });
  };
}

/** Carrega um membro que quem age pode alterar (não a si mesmo, nem papel acima do seu). */
async function manageableMember(team: TeamRepository, access: ChurchAccess, userId: string): Promise<Result<Member, DomainError>> {
  if (!canManageTeam(access)) return err(TeamErrors.forbidden());
  if (userId === access.userId) return err(TeamErrors.self());
  const member = await team.find(scopeOf(access), userId);
  if (!member) return err(TeamErrors.memberNotFound());
  if (!canManageMemberRole(access, member.role)) return err(TeamErrors.forbiddenRole());
  return ok(member);
}

export function makeChangeRole({ team }: Deps) {
  return async function changeRole(access: ChurchAccess, userId: string, role: AssignableRole): Promise<Result<void, DomainError>> {
    const member = await manageableMember(team, access, userId);
    if (!member.ok) return member;
    if (!canManageMemberRole(access, role)) return err(TeamErrors.forbiddenRole());
    await team.updateRole(scopeOf(access), userId, role);
    return ok(undefined);
  };
}

export function makeRemoveMember({ team }: Deps) {
  return async function removeMember(access: ChurchAccess, userId: string): Promise<Result<void, DomainError>> {
    const member = await manageableMember(team, access, userId);
    if (!member.ok) return member;
    await team.removeMember(scopeOf(access), userId);
    return ok(undefined);
  };
}

export type MemberPermissionsBoard = { member: Member; modules: TeamModule[] };

export function makeGetMemberPermissions({ team }: Deps) {
  return async function getMemberPermissions(access: ChurchAccess, userId: string): Promise<MemberPermissionsBoard | null> {
    if (!canManageTeam(access)) return null;
    const scope = scopeOf(access);
    const [member, modules] = await Promise.all([team.find(scope, userId), team.listModules(scope)]);
    return member ? { member, modules } : null;
  };
}

/** Grava o que o editor pode editar e quais caixas de entrada ele vê. */
export function makeSavePermissions({ team }: Deps) {
  return async function savePermissions(
    access: ChurchAccess,
    userId: string,
    permissions: ModulePermission[],
  ): Promise<Result<void, DomainError>> {
    const member = await manageableMember(team, access, userId);
    if (!member.ok) return member;
    if (member.value.role !== "editor") return err(TeamErrors.notEditor());

    const modules = new Map((await team.listModules(scopeOf(access))).map((module) => [module.id, module]));
    const clean = permissions
      .filter((permission) => modules.has(permission.moduleId))
      .map((permission) => ({
        moduleId: permission.moduleId,
        canEditContent: permission.canEditContent,
        // Caixa de entrada só existe em módulos que recebem envios do totem.
        canViewInbox: permission.canViewInbox && INBOX_MODULE_TYPES.includes(modules.get(permission.moduleId)!.moduleType),
      }))
      .filter((permission) => permission.canEditContent || permission.canViewInbox);

    await team.replacePermissions(scopeOf(access), userId, clean);
    return ok(undefined);
  };
}
