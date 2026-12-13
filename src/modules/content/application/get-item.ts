import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { ItemDetail } from "../domain/item";
import type { ContentModule, ItemRepository, ModulePermissions } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

export type ItemEditor = { module: ContentModule; item: ItemDetail | null; canEdit: boolean };

/**
 * Dados do formulário de um item. Sem id: formulário de novo item.
 * null se o módulo ou o item não existem nesta igreja.
 */
export function makeGetItem({ items, permissions }: { items: ItemRepository; permissions: ModulePermissions }) {
  return async function getItem(access: ChurchAccess, moduleSlug: string, id: string | null): Promise<ItemEditor | null> {
    const scope = scopeOf(access);
    const itemModule = await items.findModule(scope, moduleSlug);
    if (!itemModule) return null;
    const item = id ? await items.get(scope, itemModule.id, id) : null;
    if (id && !item) return null;
    return { module: itemModule, item, canEdit: await mayEditModule(permissions, access, itemModule.id) };
  };
}
