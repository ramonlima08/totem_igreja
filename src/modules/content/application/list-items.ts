import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { ItemSummary } from "../domain/item";
import type { ContentModule, ItemRepository, ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

export type ItemBoard = { module: ContentModule; items: ItemSummary[]; canEdit: boolean };

/** Módulos de inscrição da igreja (Eventos, Batismo…), para a navegação do painel. */
export function makeListItemModules({ items }: { items: ItemRepository }) {
  return function listItemModules(access: ChurchAccess): Promise<ContentModule[]> {
    return items.listModules(scopeOf(access));
  };
}

/** Itens de um módulo de inscrição. null se o módulo não existe nesta igreja. */
export function makeListItems({ items, permissions }: { items: ItemRepository; permissions: ModulePermissions }) {
  return async function listItems(access: ChurchAccess, moduleSlug: string): Promise<ItemBoard | null> {
    const scope = scopeOf(access);
    const itemModule = await items.findModule(scope, moduleSlug);
    if (!itemModule) return null;
    // Contagem de inscrições só para quem vê a caixa de entrada (a RLS esconderia do editor).
    const withEnrollments = access.role !== "editor";
    const [list, canEdit] = await Promise.all([
      items.list(scope, itemModule.id, withEnrollments),
      mayEditModule(permissions, access, itemModule.id),
    ]);
    return { module: itemModule, items: list, canEdit };
  };
}
