import type { ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { buildPixPayload } from "@/shared/kernel/pix";
import type { QrRenderer } from "@/shared/kernel/qr";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { moveInOrder, type MoveDirection } from "../domain/menu";
import type { ModulePermissions, QrEntity, QrModule, QrRepository } from "../domain/ports";
import { validateLink, validatePixKey, type PixKey, type PixKeyInput, type QrLink, type QrLinkInput } from "../domain/qrcodes";
import { scopeOf } from "../domain/scope";
import { mayEditModule } from "./content-guard";

type Deps = { qr: QrRepository; permissions: ModulePermissions };

/** Cada item vem com o QR Code que o totem vai mostrar, para conferir antes. */
export type QrLinkView = QrLink & { qrSvg: string };
export type PixKeyView = PixKey & { copyPaste: string; qrSvg: string };
export type QrBoard = { module: QrModule; links: QrLinkView[]; pix: PixKeyView[]; canEdit: boolean };

export function makeListQrModules({ qr }: Pick<Deps, "qr">) {
  return function listQrModules(access: ChurchAccess): Promise<QrModule[]> {
    return qr.listModules(scopeOf(access));
  };
}

export function makeGetQrBoard({ qr, permissions, renderer }: Deps & { renderer: QrRenderer }) {
  return async function getQrBoard(access: ChurchAccess, moduleSlug: string): Promise<QrBoard | null> {
    const scope = scopeOf(access);
    const qrModule = await qr.findModule(scope, moduleSlug);
    if (!qrModule) return null;
    // Cada módulo cuida só da sua variante: Pix ou links.
    const [links, keys, canEdit] = await Promise.all([
      qrModule.qrKind === "links" ? qr.links(scope, qrModule.id) : [],
      qrModule.qrKind === "pix" ? qr.pixKeys(scope, qrModule.id) : [],
      mayEditModule(permissions, access, qrModule.id),
    ]);
    const [linkViews, pixViews] = await Promise.all([
      Promise.all(links.map(async (link) => ({ ...link, qrSvg: await renderer.toSvg(link.value) }))),
      Promise.all(
        keys.map(async (key) => {
          const copyPaste = buildPixPayload({
            key: key.keyValue,
            receiverName: key.receiverName,
            receiverCity: key.receiverCity,
            description: key.description,
          });
          return { ...key, copyPaste, qrSvg: await renderer.toSvg(copyPaste) };
        }),
      ),
    ]);
    return { module: qrModule, links: linkViews, pix: pixViews, canEdit };
  };
}

const KIND_OF_ENTITY: Record<QrEntity, QrModule["qrKind"]> = { link: "links", pix: "pix" };

async function editable(
  { qr, permissions }: Deps,
  access: ChurchAccess,
  moduleSlug: string,
  entity: QrEntity,
): Promise<Result<QrModule, DomainError>> {
  const qrModule = await qr.findModule(scopeOf(access), moduleSlug);
  if (!qrModule) return err(ContentErrors.contentModuleNotFound());
  if (qrModule.qrKind !== KIND_OF_ENTITY[entity]) return err(ContentErrors.wrongQrKind(qrModule.qrKind));
  if (!(await mayEditModule(permissions, access, qrModule.id))) return err(ContentErrors.forbidden());
  return ok(qrModule);
}

export function makeSaveQrLink(deps: Deps) {
  return async function saveQrLink(
    access: ChurchAccess,
    moduleSlug: string,
    id: string | null,
    input: QrLinkInput,
  ): Promise<Result<string, DomainError>> {
    const target = await editable(deps, access, moduleSlug, "link");
    if (!target.ok) return target;
    const valid = validateLink(input);
    if (!valid.ok) return valid;
    const scope = scopeOf(access);
    if (!id) return ok(await deps.qr.createLink(scope, target.value.id, valid.value));
    return (await deps.qr.updateLink(scope, target.value.id, id, valid.value)) ? ok(id) : err(ContentErrors.qrEntryNotFound());
  };
}

export function makeSavePixKey(deps: Deps) {
  return async function savePixKey(
    access: ChurchAccess,
    moduleSlug: string,
    id: string | null,
    input: PixKeyInput,
  ): Promise<Result<string, DomainError>> {
    const target = await editable(deps, access, moduleSlug, "pix");
    if (!target.ok) return target;
    const valid = validatePixKey(input);
    if (!valid.ok) return valid;
    const scope = scopeOf(access);
    if (!id) return ok(await deps.qr.createPixKey(scope, target.value.id, valid.value));
    return (await deps.qr.updatePixKey(scope, target.value.id, id, valid.value)) ? ok(id) : err(ContentErrors.qrEntryNotFound());
  };
}

export function makeDeleteQrEntry(deps: Deps) {
  return async function deleteQrEntry(access: ChurchAccess, moduleSlug: string, entity: QrEntity, id: string): Promise<Result<void, DomainError>> {
    const target = await editable(deps, access, moduleSlug, entity);
    if (!target.ok) return target;
    return (await deps.qr.remove(scopeOf(access), target.value.id, entity, id)) ? ok(undefined) : err(ContentErrors.qrEntryNotFound());
  };
}

export function makeMoveQrEntry(deps: Deps) {
  return async function moveQrEntry(
    access: ChurchAccess,
    moduleSlug: string,
    entity: QrEntity,
    id: string,
    direction: MoveDirection,
  ): Promise<Result<void, DomainError>> {
    const target = await editable(deps, access, moduleSlug, entity);
    if (!target.ok) return target;
    const scope = scopeOf(access);
    const list = entity === "link" ? await deps.qr.links(scope, target.value.id) : await deps.qr.pixKeys(scope, target.value.id);
    if (!list.some((entry) => entry.id === id)) return err(ContentErrors.qrEntryNotFound());
    const order = moveInOrder(list.map((entry) => entry.id), id, direction);
    if (!order) return err(ContentErrors.cannotMove());
    await deps.qr.reorder(scope, target.value.id, entity, order);
    return ok(undefined);
  };
}
