import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";
import type { ImageRef } from "./image-ref";

/** Culto ou encontro fixo da semana (módulo do tipo "schedule"). */
export type Schedule = {
  id: string;
  title: string;
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** "HH:MM" */
  startTime: string;
  endTime: string | null;
  location: string | null;
  description: string | null;
  /** Aparece no totem? */
  active: boolean;
  /** Capa opcional; sem ela o totem mostra o card colorido. */
  cover: ImageRef | null;
};

export type ScheduleInput = Omit<Schedule, "id" | "cover"> & { coverMediaId: string | null };

/** Módulo de horários da igreja (normalmente "Cultos"). */
export type ScheduleModule = { id: string; title: string };

export const SCHEDULE_LIMITS = { title: 80, location: 80, description: 160 } as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const blankToNull = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
};

/** Normaliza e valida os dados de um culto antes de gravar. */
export function validateSchedule(input: ScheduleInput): Result<ScheduleInput, DomainError> {
  const title = input.title.trim();
  if (!title) return err(ContentErrors.required("title", "Informe o nome do culto."));
  if (title.length > SCHEDULE_LIMITS.title) return err(ContentErrors.tooLong("title", SCHEDULE_LIMITS.title));

  if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6) {
    return err(ContentErrors.invalid("weekday", "Escolha o dia da semana."));
  }
  if (!TIME.test(input.startTime)) return err(ContentErrors.invalid("startTime", "Informe o horário de início."));

  const endTime = blankToNull(input.endTime);
  if (endTime && !TIME.test(endTime)) return err(ContentErrors.invalid("endTime", "Horário de término inválido."));
  if (endTime && endTime <= input.startTime) {
    return err(ContentErrors.invalid("endTime", "O término precisa ser depois do início."));
  }

  const location = blankToNull(input.location);
  if (location && location.length > SCHEDULE_LIMITS.location) return err(ContentErrors.tooLong("location", SCHEDULE_LIMITS.location));
  const description = blankToNull(input.description);
  if (description && description.length > SCHEDULE_LIMITS.description) {
    return err(ContentErrors.tooLong("description", SCHEDULE_LIMITS.description));
  }

  return ok({
    title,
    weekday: input.weekday,
    startTime: input.startTime,
    endTime,
    location,
    description,
    active: Boolean(input.active),
    coverMediaId: input.coverMediaId ?? null,
  });
}
