import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "./auth";

/** Dados mínimos do usuário logado que as telas e casos de uso precisam. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
};

/** Lê a sessão do cookie uma vez por requisição (Data Access Layer). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, isSuperAdmin } = session.user;
  return { id, name, email, isSuperAdmin: Boolean(isSuperAdmin) };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSuperAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/admin");
  return user;
}

/** Para onde mandar o usuário depois de entrar. */
export function homePathFor(user: Pick<CurrentUser, "isSuperAdmin">): string {
  return user.isSuperAdmin ? "/platform/igrejas" : "/admin";
}
