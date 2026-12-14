import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";

/** Foto já enviada (módulo media): o id vai para o banco, o endereço é para mostrar. */
export type LeaderPhoto = { id: string; url: string };

/** Pastor ou líder (módulo do tipo "people"). A ordem da lista é a ordem no totem. */
export type Leader = { id: string; name: string; roleTitle: string | null; bio: string | null; active: boolean; photo: LeaderPhoto | null };
export type LeaderInput = Omit<Leader, "id" | "photo"> & { photoMediaId: string | null };

export const LEADER_LIMITS = { name: 80, roleTitle: 80, bio: 600 } as const;

const clean = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
};

export function validateLeader(input: LeaderInput): Result<LeaderInput, DomainError> {
  const name = clean(input.name);
  if (!name) return err(ContentErrors.required("name", "Informe o nome."));
  const values = { name, roleTitle: clean(input.roleTitle), bio: clean(input.bio) };
  for (const [field, value] of Object.entries(values) as [keyof typeof LEADER_LIMITS, string | null][]) {
    if (value && value.length > LEADER_LIMITS[field]) return err(ContentErrors.tooLong(field, LEADER_LIMITS[field]));
  }
  return ok({ ...values, active: Boolean(input.active), photoMediaId: input.photoMediaId ?? null });
}
