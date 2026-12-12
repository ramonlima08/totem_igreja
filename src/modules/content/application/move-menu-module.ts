import { canManageMenu, type ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { moveInOrder, type MoveDirection } from "../domain/menu";
import type { MenuRepository } from "../domain/ports";

/** Sobe ou desce um módulo uma posição no menu do totem. */
export function makeMoveMenuModule({ menu }: { menu: MenuRepository }) {
  return async function moveMenuModule(
    access: ChurchAccess,
    moduleId: string,
    direction: MoveDirection,
  ): Promise<Result<void, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());

    const modules = await menu.list(access.tenant.id, access.userId);
    if (!modules.some((module) => module.id === moduleId)) return err(ContentErrors.moduleNotFound());

    const order = moveInOrder(modules.map((module) => module.id), moduleId, direction);
    if (!order) return err(ContentErrors.cannotMove());

    await menu.reorder(access.tenant.id, access.userId, order);
    return ok(undefined);
  };
}
