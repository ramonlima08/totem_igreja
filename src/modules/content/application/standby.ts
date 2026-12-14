import { canManageMenu, type ChurchAccess } from "@/shared/kernel/church-access";
import type { DomainError } from "@/shared/kernel/errors";
import { isKioskOrientation, type KioskOrientation } from "@/shared/kernel/kiosk-orientation";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "../domain/errors";
import { moveInOrder, type MoveDirection } from "../domain/menu";
import type { StandbyRepository } from "../domain/ports";
import { scopeOf } from "../domain/scope";
import { STANDBY_LIMITS, validateStandbySlide, type StandbySlide, type StandbySlideInput } from "../domain/standby";

// Tela de descanso e formato do totem: valem para o totem inteiro, então quem organiza
// o menu (responsável e administradores) é quem altera.

type Deps = { standby: StandbyRepository };

export type StandbyBoard = { orientation: KioskOrientation; slides: StandbySlide[]; canEdit: boolean };

export function makeGetStandbyBoard({ standby }: Deps) {
  return async function getStandbyBoard(access: ChurchAccess): Promise<StandbyBoard> {
    const scope = scopeOf(access);
    const [orientation, slides] = await Promise.all([standby.getOrientation(scope), standby.list(scope)]);
    return { orientation, slides, canEdit: canManageMenu(access) };
  };
}

/** Orientação do totem (para o painel recomendar o formato das imagens). */
export function makeGetKioskOrientation({ standby }: Deps) {
  return (access: ChurchAccess): Promise<KioskOrientation> => standby.getOrientation(scopeOf(access));
}

export function makeSetKioskOrientation({ standby }: Deps) {
  return async function setKioskOrientation(access: ChurchAccess, orientation: string): Promise<Result<void, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());
    if (!isKioskOrientation(orientation)) return err(ContentErrors.invalidOrientation());
    await standby.setOrientation(scopeOf(access), orientation);
    return ok(undefined);
  };
}

export function makeSaveStandbySlide({ standby }: Deps) {
  return async function saveStandbySlide(
    access: ChurchAccess,
    id: string | null,
    input: StandbySlideInput,
  ): Promise<Result<string, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());
    const valid = validateStandbySlide(input);
    if (!valid.ok) return valid;
    const scope = scopeOf(access);
    if (!id) {
      if ((await standby.list(scope)).length >= STANDBY_LIMITS.slides) return err(ContentErrors.tooManyStandbySlides(STANDBY_LIMITS.slides));
      return ok(await standby.create(scope, valid.value));
    }
    return (await standby.update(scope, id, valid.value)) ? ok(id) : err(ContentErrors.standbySlideNotFound());
  };
}

export function makeDeleteStandbySlide({ standby }: Deps) {
  return async function deleteStandbySlide(access: ChurchAccess, id: string): Promise<Result<void, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());
    return (await standby.remove(scopeOf(access), id)) ? ok(undefined) : err(ContentErrors.standbySlideNotFound());
  };
}

export function makeMoveStandbySlide({ standby }: Deps) {
  return async function moveStandbySlide(access: ChurchAccess, id: string, direction: MoveDirection): Promise<Result<void, DomainError>> {
    if (!canManageMenu(access)) return err(ContentErrors.forbidden());
    const scope = scopeOf(access);
    const slides = await standby.list(scope);
    if (!slides.some((slide) => slide.id === id)) return err(ContentErrors.standbySlideNotFound());
    const order = moveInOrder(slides.map((slide) => slide.id), id, direction);
    if (!order) return err(ContentErrors.cannotMove());
    await standby.reorder(scope, order);
    return ok(undefined);
  };
}
