import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { validatePage, type PageModule, type PageSection } from "../domain/page";
import type { ModulePermissions, PageRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

type Deps = { pages: PageRepository; permissions: ModulePermissions };

export type PageBoard = { module: PageModule; sections: PageSection[]; canEdit: boolean };

/** Páginas da igreja (Nossa igreja, Fale conosco…), para o menu do painel. */
export function makeListPageModules({ pages }: Pick<Deps, "pages">) {
  return function listPageModules(access: ChurchAccess): Promise<PageModule[]> {
    return pages.listModules(scopeOf(access));
  };
}

export function makeGetPage({ pages, permissions }: Deps) {
  return async function getPage(access: ChurchAccess, moduleSlug: string): Promise<PageBoard | null> {
    const scope = scopeOf(access);
    const pageModule = await pages.findModule(scope, moduleSlug);
    if (!pageModule) return null;
    const [sections, canEdit] = await Promise.all([pages.sections(scope, pageModule.id), mayEditModule(permissions, access, pageModule.id)]);
    return { module: pageModule, sections, canEdit };
  };
}

/** Grava todos os blocos da página de uma vez, na ordem recebida. */
export function makeSavePage({ pages, permissions }: Deps) {
  return async function savePage(access: ChurchAccess, moduleSlug: string, sections: PageSection[]): Promise<Result<void, DomainError>> {
    const scope = scopeOf(access);
    const pageModule = await pages.findModule(scope, moduleSlug);
    if (!pageModule) return err(ContentErrors.contentModuleNotFound());
    if (!(await mayEditModule(permissions, access, pageModule.id))) return err(ContentErrors.forbidden());
    const valid = validatePage(sections);
    if (!valid.ok) return valid;
    return (await pages.save(scope, pageModule.id, valid.value)) ? ok(undefined) : err(ContentErrors.sectionNotFound());
  };
}
