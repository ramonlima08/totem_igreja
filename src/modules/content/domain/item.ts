import type { EventTheme } from "@/shared/kernel/event-themes";
import { isEventTheme } from "@/shared/kernel/event-themes";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";
import { zonedLocalToDate } from "@/shared/kernel/zoned-time";

import { ContentErrors } from "./errors";
import type { ImageRef } from "./image-ref";

// Itens com inscrição: eventos, batismo, ministérios e cursos (módulos do tipo "enrollable").

export type ItemStatus = "draft" | "published" | "archived";

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Arquivado",
};

/** Turma ou encontro: semanal (dia da semana) ou numa data. Horas "HH:MM". */
export type ItemSession = {
  weekday: number | null;
  startsOn: string | null;
  startTime: string;
  endTime: string | null;
  room: string | null;
};

/** Como o painel envia e recebe um item: datas na hora local da igreja ("YYYY-MM-DDTHH:MM"). */
export type ItemInput = {
  title: string;
  summary: string | null;
  description: string | null;
  location: string | null;
  startsAt: string | null;
  endsAt: string | null;
  enrollmentOpen: boolean;
  enrollmentUntil: string | null;
  /** null = vagas ilimitadas */
  capacity: number | null;
  showInStandby: boolean;
  theme: EventTheme;
  /** Capa opcional; sem ela o totem usa a cor (theme). */
  coverMediaId: string | null;
  status: ItemStatus;
  sessions: ItemSession[];
};

/** O que vai para o banco depois de validado (datas já em UTC). */
export type ItemWrite = Omit<ItemInput, "startsAt" | "endsAt" | "enrollmentUntil"> & {
  startsAt: Date | null;
  endsAt: Date | null;
  enrollmentUntil: Date | null;
};

/** Linha da lista do painel. */
export type ItemSummary = {
  id: string;
  title: string;
  summary: string | null;
  location: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  status: ItemStatus;
  enrollmentOpen: boolean;
  enrollmentUntil: Date | null;
  capacity: number | null;
  showInStandby: boolean;
  theme: EventTheme;
  sessionCount: number;
  /** Inscrições confirmadas; null quando quem vê não tem acesso às inscrições. */
  enrolled: number | null;
};

/** Item completo para o formulário de edição. */
export type ItemDetail = { id: string; cover: ImageRef | null } & ItemWrite;

export const ITEM_LIMITS = {
  title: 100,
  summary: 140,
  description: 2000,
  location: 100,
  room: 60,
  capacity: 100_000,
  sessions: 30,
} as const;

export const EMPTY_ITEM: ItemInput = {
  title: "",
  summary: null,
  description: null,
  location: null,
  startsAt: null,
  endsAt: null,
  enrollmentOpen: true,
  enrollmentUntil: null,
  capacity: null,
  showInStandby: false,
  theme: "ocean",
  coverMediaId: null,
  status: "draft",
  sessions: [],
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const clean = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
};

function text(field: keyof typeof ITEM_LIMITS, value: string | null): Result<string | null, DomainError> {
  const cleaned = clean(value);
  if (cleaned && cleaned.length > ITEM_LIMITS[field]) return err(ContentErrors.tooLong(field, ITEM_LIMITS[field]));
  return ok(cleaned);
}

function moment(field: string, value: string | null, timeZone: string, message: string): Result<Date | null, DomainError> {
  if (!clean(value)) return ok(null);
  const date = zonedLocalToDate(value!.trim(), timeZone);
  return date ? ok(date) : err(ContentErrors.invalid(field, message));
}

function validateSession(session: ItemSession, index: number): Result<ItemSession, DomainError> {
  const field = `sessions.${index}`;
  const label = `Turma ${index + 1}`;
  const weekday = session.weekday;
  const startsOn = clean(session.startsOn);
  if (weekday === null && !startsOn) return err(ContentErrors.invalid(field, `${label}: escolha o dia da semana ou uma data.`));
  if (weekday !== null && (!Number.isInteger(weekday) || weekday < 0 || weekday > 6)) {
    return err(ContentErrors.invalid(field, `${label}: dia da semana inválido.`));
  }
  if (startsOn && !DATE.test(startsOn)) return err(ContentErrors.invalid(field, `${label}: data inválida.`));
  if (!TIME.test(session.startTime)) return err(ContentErrors.invalid(field, `${label}: informe o horário de início.`));
  const endTime = clean(session.endTime);
  if (endTime && (!TIME.test(endTime) || endTime <= session.startTime)) {
    return err(ContentErrors.invalid(field, `${label}: o término precisa ser depois do início.`));
  }
  const room = clean(session.room);
  if (room && room.length > ITEM_LIMITS.room) return err(ContentErrors.invalid(field, `${label}: sala com no máximo ${ITEM_LIMITS.room} caracteres.`));
  return ok({ weekday, startsOn, startTime: session.startTime, endTime, room });
}

/** Normaliza e valida um item; converte as datas do fuso da igreja para UTC. */
export function validateItem(input: ItemInput, timeZone: string): Result<ItemWrite, DomainError> {
  const title = input.title.trim();
  if (!title) return err(ContentErrors.required("title", "Informe o título."));
  if (title.length > ITEM_LIMITS.title) return err(ContentErrors.tooLong("title", ITEM_LIMITS.title));

  const summary = text("summary", input.summary);
  if (!summary.ok) return summary;
  const description = text("description", input.description);
  if (!description.ok) return description;
  const location = text("location", input.location);
  if (!location.ok) return location;

  const startsAt = moment("startsAt", input.startsAt, timeZone, "Data de início inválida.");
  if (!startsAt.ok) return startsAt;
  const endsAt = moment("endsAt", input.endsAt, timeZone, "Data de término inválida.");
  if (!endsAt.ok) return endsAt;
  if (startsAt.value && endsAt.value && endsAt.value < startsAt.value) {
    return err(ContentErrors.invalid("endsAt", "O término precisa ser depois do início."));
  }
  const enrollmentUntil = moment("enrollmentUntil", input.enrollmentUntil, timeZone, "Prazo de inscrição inválido.");
  if (!enrollmentUntil.ok) return enrollmentUntil;

  if (input.capacity !== null && (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > ITEM_LIMITS.capacity)) {
    return err(ContentErrors.invalid("capacity", "Informe um número de vagas maior que zero (ou deixe em branco para ilimitado)."));
  }
  if (!isEventTheme(input.theme)) return err(ContentErrors.invalid("theme", "Escolha uma cor."));
  if (!["draft", "published", "archived"].includes(input.status)) return err(ContentErrors.invalid("status", "Situação inválida."));

  if (input.sessions.length > ITEM_LIMITS.sessions) {
    return err(ContentErrors.invalid("sessions", `Cadastre no máximo ${ITEM_LIMITS.sessions} turmas.`));
  }
  const sessions: ItemSession[] = [];
  for (const [index, session] of input.sessions.entries()) {
    const valid = validateSession(session, index);
    if (!valid.ok) return valid;
    sessions.push(valid.value);
  }

  return ok({
    title,
    summary: summary.value,
    description: description.value,
    location: location.value,
    startsAt: startsAt.value,
    endsAt: endsAt.value,
    enrollmentOpen: Boolean(input.enrollmentOpen),
    enrollmentUntil: enrollmentUntil.value,
    capacity: input.capacity,
    showInStandby: Boolean(input.showInStandby),
    theme: input.theme,
    coverMediaId: input.coverMediaId ?? null,
    status: input.status,
    sessions,
  });
}

/** Situação mostrada na lista: encerrado quando o período (ou o início) já passou. */
export function isFinished(item: Pick<ItemSummary, "startsAt" | "endsAt">, now: Date): boolean {
  const end = item.endsAt ?? item.startsAt;
  return end !== null && end < now;
}
