import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { validateLeader, type Leader, type LeaderInput } from "../domain/leader";
import { moveInOrder, type MoveDirection } from "../domain/menu";
import type { ContentModule, LeaderRepository, ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

type Deps = { leaders: LeaderRepository; permissions: ModulePermissions };

export type LeaderBoard = { module: ContentModule; leaders: Leader[]; canEdit: boolean };

export function makeListLeaders({ leaders, permissions }: Deps) {
  return async function listLeaders(access: ChurchAccess): Promise<LeaderBoard | null> {
    const scope = scopeOf(access);
    const peopleModule = await leaders.findModule(scope);
    if (!peopleModule) return null;
    const [list, canEdit] = await Promise.all([leaders.list(scope, peopleModule.id), mayEditModule(permissions, access, peopleModule.id)]);
    return { module: peopleModule, leaders: list, canEdit };
  };
}

/** Nome do módulo de liderança (para o menu do painel); null se a igreja não tem. */
export function makeLeadersTitle({ leaders }: Pick<Deps, "leaders">) {
  return async function leadersTitle(access: ChurchAccess): Promise<string | null> {
    return (await leaders.findModule(scopeOf(access)))?.title ?? null;
  };
}

async function editable({ leaders, permissions }: Deps, access: ChurchAccess): Promise<Result<ContentModule, DomainError>> {
  const peopleModule = await leaders.findModule(scopeOf(access));
  if (!peopleModule) return err(ContentErrors.noPeopleModule());
  if (!(await mayEditModule(permissions, access, peopleModule.id))) return err(ContentErrors.forbidden());
  return ok(peopleModule);
}

export function makeSaveLeader(deps: Deps) {
  return async function saveLeader(access: ChurchAccess, id: string | null, input: LeaderInput): Promise<Result<string, DomainError>> {
    const target = await editable(deps, access);
    if (!target.ok) return target;
    const valid = validateLeader(input);
    if (!valid.ok) return valid;
    const scope = scopeOf(access);
    if (!id) return ok(await deps.leaders.create(scope, target.value.id, valid.value));
    return (await deps.leaders.update(scope, target.value.id, id, valid.value)) ? ok(id) : err(ContentErrors.leaderNotFound());
  };
}

export function makeDeleteLeader(deps: Deps) {
  return async function deleteLeader(access: ChurchAccess, id: string): Promise<Result<void, DomainError>> {
    const target = await editable(deps, access);
    if (!target.ok) return target;
    return (await deps.leaders.remove(scopeOf(access), target.value.id, id)) ? ok(undefined) : err(ContentErrors.leaderNotFound());
  };
}

/** Sobe ou desce uma pessoa na lista (a ordem é a do totem). */
export function makeMoveLeader(deps: Deps) {
  return async function moveLeader(access: ChurchAccess, id: string, direction: MoveDirection): Promise<Result<void, DomainError>> {
    const target = await editable(deps, access);
    if (!target.ok) return target;
    const scope = scopeOf(access);
    const list = await deps.leaders.list(scope, target.value.id);
    if (!list.some((leader) => leader.id === id)) return err(ContentErrors.leaderNotFound());
    const order = moveInOrder(list.map((leader) => leader.id), id, direction);
    if (!order) return err(ContentErrors.cannotMove());
    await deps.leaders.reorder(scope, target.value.id, order);
    return ok(undefined);
  };
}
