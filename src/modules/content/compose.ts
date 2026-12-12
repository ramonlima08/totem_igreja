import type { RunInContext } from "@/db/context";

import { makeListMenu } from "./application/list-menu";
import { makeMoveMenuModule } from "./application/move-menu-module";
import { makeUpdateMenuModule } from "./application/update-menu-module";
import { DrizzleMenuRepository } from "./infrastructure/drizzle-menu-repository";

/** Casos de uso do conteúdo da igreja (o que o totem mostra). */
export function composeContent(run: RunInContext) {
  const menu = new DrizzleMenuRepository(run);

  return {
    listMenu: makeListMenu({ menu }),
    updateMenuModule: makeUpdateMenuModule({ menu }),
    moveMenuModule: makeMoveMenuModule({ menu }),
  };
}
