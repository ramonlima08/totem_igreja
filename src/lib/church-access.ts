import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { tenancy } from "@/modules/tenancy";
import type { ChurchAccess } from "@/shared/kernel/church-access";

import { requireUser } from "./session";

/**
 * Igreja aberta no painel (pelo slug da URL) e o papel do usuário logado nela.
 * Quem não faz parte da equipe recebe 404 — não revelamos que a igreja existe.
 * Uma consulta por requisição (React cache).
 */
export const requireChurchAccess = cache(async (slug: string): Promise<ChurchAccess> => {
  const user = await requireUser();
  const access = await tenancy.getChurchAccess(slug, { userId: user.id, isSuperAdmin: user.isSuperAdmin });
  if (!access) notFound();
  return access;
});
