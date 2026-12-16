"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ACCOUNT_DISABLED, auth } from "@/lib/auth";
import { homePathFor } from "@/lib/session";

export type SignInState = { error?: string; email?: string };

const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  const parsed = credentialsSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: "Informe um e-mail válido e a senha.", email };

  let isSuperAdmin = false;
  try {
    const result = await auth.api.signInEmail({ body: parsed.data, headers: await headers() });
    isSuperAdmin = Boolean(result.user.isSuperAdmin);
  } catch (error) {
    if (isAPIError(error)) {
      if (error.body?.code === ACCOUNT_DISABLED) {
        return { error: "Esta conta foi desativada. Fale com o administrador da plataforma.", email };
      }
      return error.status === "TOO_MANY_REQUESTS"
        ? { error: "Muitas tentativas. Aguarde um pouco e tente de novo.", email }
        : { error: "E-mail ou senha incorretos.", email };
    }
    throw error;
  }

  redirect(homePathFor({ isSuperAdmin }));
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
