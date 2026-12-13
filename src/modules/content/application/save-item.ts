import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { validateItem, type ItemInput, type ItemStatus } from "../domain/item";
import type { ItemRepository, ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

type Deps = { items: ItemRepository; permissions: ModulePermissions };

async function editableModule({ items, permissions }: Deps, access: ChurchAccess, moduleSlug: string) {
  const itemModule = await items.findModule(scopeOf(access), moduleSlug);
  if (!itemModule) return err(ContentErrors.contentModuleNotFound());
  if (!(await mayEditModule(permissions, access, itemModule.id))) return err(ContentErrors.forbidden());
  return ok(itemModule);
}

/** Cria (sem id) ou atualiza um item com inscrição, com as turmas. Devolve o id. */
export function makeSaveItem(deps: Deps) {
  return async function saveItem(
    access: ChurchAccess,
    moduleSlug: string,
    id: string | null,
    input: ItemInput,
  ): Promise<Result<string, DomainError>> {
    const target = await editableModule(deps, access, moduleSlug);
    if (!target.ok) return target;

    const valid = validateItem(input, access.tenant.timezone);
    if (!valid.ok) return valid;

    const scope = scopeOf(access);
    if (!id) return ok(await deps.items.create(scope, target.value.id, valid.value));
    const updated = await deps.items.update(scope, target.value.id, id, valid.value);
    return updated ? ok(id) : err(ContentErrors.itemNotFound());
  };
}

/** Publica, volta para rascunho ou arquiva (arquivado sai do totem e mantém as inscrições). */
export function makeSetItemStatus(deps: Deps) {
  return async function setItemStatus(
    access: ChurchAccess,
    moduleSlug: string,
    id: string,
    status: ItemStatus,
  ): Promise<Result<void, DomainError>> {
    const target = await editableModule(deps, access, moduleSlug);
    if (!target.ok) return target;
    const updated = await deps.items.setStatus(scopeOf(access), target.value.id, id, status);
    return updated ? ok(undefined) : err(ContentErrors.itemNotFound());
  };
}

/** Exclui um item sem inscrições (com inscrições, o caminho é arquivar). */
export function makeDeleteItem(deps: Deps) {
  return async function deleteItem(access: ChurchAccess, moduleSlug: string, id: string): Promise<Result<void, DomainError>> {
    const target = await editableModule(deps, access, moduleSlug);
    if (!target.ok) return target;
    const outcome = await deps.items.remove(scopeOf(access), target.value.id, id);
    if (outcome === "not_found") return err(ContentErrors.itemNotFound());
    if (outcome === "has_enrollments") return err(ContentErrors.itemHasEnrollments());
    return ok(undefined);
  };
}
