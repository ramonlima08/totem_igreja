import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { validateLifeGroup, type DirectoryModule, type LifeGroup, type LifeGroupInput, type LifeGroupOptions } from "../domain/life-group";
import type { LifeGroupRepository, ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

type Deps = { groups: LifeGroupRepository; permissions: ModulePermissions };

export type LifeGroupBoard = { module: DirectoryModule; groups: LifeGroup[]; options: LifeGroupOptions; canEdit: boolean };

/** Grupos de vida da igreja para o painel. null se a igreja não tem módulo de grupos. */
export function makeListLifeGroups({ groups, permissions }: Deps) {
  return async function listLifeGroups(access: ChurchAccess): Promise<LifeGroupBoard | null> {
    const scope = scopeOf(access);
    const directory = await groups.findModule(scope);
    if (!directory) return null;
    const [list, options, canEdit] = await Promise.all([
      groups.list(scope, directory.id, access.role !== "editor"),
      groups.options(scope),
      mayEditModule(permissions, access, directory.id),
    ]);
    return { module: directory, groups: list, options, canEdit };
  };
}

/** Nome do módulo de grupos (para o menu do painel); null se a igreja não tem. */
export function makeLifeGroupsTitle({ groups }: Pick<Deps, "groups">) {
  return async function lifeGroupsTitle(access: ChurchAccess): Promise<string | null> {
    return (await groups.findModule(scopeOf(access)))?.title ?? null;
  };
}

/** Módulo de grupos que esta pessoa pode editar. */
async function editableDirectory({ groups, permissions }: Deps, access: ChurchAccess): Promise<Result<DirectoryModule, DomainError>> {
  const directory = await groups.findModule(scopeOf(access));
  if (!directory) return err(ContentErrors.noDirectoryModule());
  if (!(await mayEditModule(permissions, access, directory.id))) return err(ContentErrors.forbidden());
  return ok(directory);
}

export function makeSaveLifeGroup(deps: Deps) {
  return async function saveLifeGroup(access: ChurchAccess, id: string | null, input: LifeGroupInput): Promise<Result<string, DomainError>> {
    const directory = await editableDirectory(deps, access);
    if (!directory.ok) return directory;
    const valid = validateLifeGroup(input);
    if (!valid.ok) return valid;
    const scope = scopeOf(access);
    if (!id) return ok(await deps.groups.create(scope, directory.value.id, valid.value));
    return (await deps.groups.update(scope, directory.value.id, id, valid.value)) ? ok(id) : err(ContentErrors.lifeGroupNotFound());
  };
}

/** Mostra ou tira do totem sem apagar (mantém os pedidos de participação). */
export function makeSetLifeGroupActive(deps: Deps) {
  return async function setLifeGroupActive(access: ChurchAccess, id: string, active: boolean): Promise<Result<void, DomainError>> {
    const directory = await editableDirectory(deps, access);
    if (!directory.ok) return directory;
    const updated = await deps.groups.setActive(scopeOf(access), directory.value.id, id, active);
    return updated ? ok(undefined) : err(ContentErrors.lifeGroupNotFound());
  };
}

export function makeDeleteLifeGroup(deps: Deps) {
  return async function deleteLifeGroup(access: ChurchAccess, id: string): Promise<Result<void, DomainError>> {
    const directory = await editableDirectory(deps, access);
    if (!directory.ok) return directory;
    const outcome = await deps.groups.remove(scopeOf(access), directory.value.id, id);
    if (outcome === "not_found") return err(ContentErrors.lifeGroupNotFound());
    if (outcome === "has_contacts") return err(ContentErrors.lifeGroupHasContacts());
    return ok(undefined);
  };
}
