import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";

// Grupos de vida (módulo do tipo "directory"): encontros nas casas, filtrados no totem por bairro e público.

export type LifeGroup = {
  id: string;
  name: string;
  neighborhood: string | null;
  city: string | null;
  address: string | null;
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** "HH:MM" */
  startTime: string;
  audience: string | null;
  hostName: string | null;
  active: boolean;
  /** Pedidos de "Quero participar"; null quando quem vê não acessa a caixa de entrada. */
  interested: number | null;
};

export type LifeGroupInput = Omit<LifeGroup, "id" | "interested">;

/** Depois de validado: o bairro vira par cidade/nome (criado se ainda não existir). */
export type LifeGroupWrite = Omit<LifeGroupInput, "neighborhood" | "city"> & {
  neighborhood: { name: string; city: string } | null;
};

export type DirectoryModule = { id: string; title: string };

/** Sugestões do formulário: bairros e públicos já usados pela igreja. */
export type LifeGroupOptions = { neighborhoods: { name: string; city: string }[]; audiences: string[] };

export const LIFE_GROUP_LIMITS = { name: 80, neighborhood: 60, city: 60, address: 160, audience: 40, hostName: 80 } as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const clean = (value: string | null | undefined) => {
  const trimmed = value?.trim().replace(/\s+/g, " ") ?? "";
  return trimmed ? trimmed : null;
};

export function validateLifeGroup(input: LifeGroupInput): Result<LifeGroupWrite, DomainError> {
  const name = clean(input.name);
  if (!name) return err(ContentErrors.required("name", "Informe o nome do grupo."));

  const texts = {
    name,
    neighborhood: clean(input.neighborhood),
    city: clean(input.city),
    address: clean(input.address),
    audience: clean(input.audience),
    hostName: clean(input.hostName),
  };
  for (const [field, value] of Object.entries(texts) as [keyof typeof LIFE_GROUP_LIMITS, string | null][]) {
    if (value && value.length > LIFE_GROUP_LIMITS[field]) return err(ContentErrors.tooLong(field, LIFE_GROUP_LIMITS[field]));
  }
  if (texts.neighborhood && !texts.city) return err(ContentErrors.required("city", "Informe a cidade do bairro."));

  if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6) {
    return err(ContentErrors.invalid("weekday", "Escolha o dia da semana."));
  }
  if (!TIME.test(input.startTime)) return err(ContentErrors.invalid("startTime", "Informe o horário."));

  return ok({
    name,
    neighborhood: texts.neighborhood ? { name: texts.neighborhood, city: texts.city! } : null,
    address: texts.address,
    weekday: input.weekday,
    startTime: input.startTime,
    audience: texts.audience,
    hostName: texts.hostName,
    active: Boolean(input.active),
  });
}
