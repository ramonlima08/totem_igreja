import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";
import type { ImageRef } from "./image-ref";

/** Arte da tela de descanso (slides da tabela standby_slides). A ordem da lista é a do totem. */
export type StandbySlide = { id: string; title: string; durationS: number; active: boolean; image: ImageRef };
export type StandbySlideInput = { title: string; mediaId: string; durationS: number; active: boolean };

export const STANDBY_LIMITS = { title: 80, minDuration: 3, maxDuration: 120, defaultDuration: 10, slides: 30 } as const;

export function validateStandbySlide(input: StandbySlideInput): Result<StandbySlideInput, DomainError> {
  const title = input.title.trim();
  if (!title) return err(ContentErrors.required("title", "Dê um nome para a arte (ex.: Conferência de Jovens)."));
  if (title.length > STANDBY_LIMITS.title) return err(ContentErrors.tooLong("title", STANDBY_LIMITS.title));
  if (!input.mediaId) return err(ContentErrors.required("image", "Escolha a imagem da arte."));
  const { minDuration, maxDuration } = STANDBY_LIMITS;
  if (!Number.isInteger(input.durationS) || input.durationS < minDuration || input.durationS > maxDuration) {
    return err(ContentErrors.invalid("durationS", `O tempo na tela vai de ${minDuration} a ${maxDuration} segundos.`));
  }
  return ok({ title, mediaId: input.mediaId, durationS: input.durationS, active: Boolean(input.active) });
}
