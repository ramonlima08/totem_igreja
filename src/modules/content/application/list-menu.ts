import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { MenuModule } from "../domain/menu";
import type { MenuRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";

/** Módulos do menu do totem, na ordem em que aparecem. Toda a equipe pode ver. */
export function makeListMenu({ menu }: { menu: MenuRepository }) {
  return function listMenu(access: ChurchAccess): Promise<MenuModule[]> {
    return menu.list(scopeOf(access));
  };
}
