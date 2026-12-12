"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/session";

export type ChangePasswordState = { error?: string; fieldErrors?: Partial<Record<Field, string>> };
type Field = "currentPassword" | "newPassword" | "confirmPassword";

const MIN_LENGTH = 8;

const schema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    newPassword: z
      .string()
      .min(MIN_LENGTH, `A nova senha precisa ter pelo menos ${MIN_LENGTH} caracteres.`)
      .max(128, "A nova senha pode ter no máximo 128 caracteres."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "A confirmação não confere com a nova senha.",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "A nova senha precisa ser diferente da atual.",
  });

/** Troca a senha do usuário logado, encerra todas as sessões dele e volta para o login. */
export async function changePassword(_previous: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  await requireUser();

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: ChangePasswordState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field;
      fieldErrors[field] ??= issue.message;
    }
    return { fieldErrors };
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      const code = (error.body as { code?: string } | undefined)?.code;
      if (code === "INVALID_PASSWORD") return { fieldErrors: { currentPassword: "Senha atual incorreta." } };
      if (code === "PASSWORD_TOO_SHORT") return { fieldErrors: { newPassword: `A nova senha precisa ter pelo menos ${MIN_LENGTH} caracteres.` } };
      if (error.status === "TOO_MANY_REQUESTS") return { error: "Muitas tentativas. Aguarde um pouco e tente de novo." };
      return { error: "Não foi possível alterar a senha. Tente de novo." };
    }
    throw error;
  }

  // A troca encerra as sessões (inclusive esta): entra de novo já com a senha nova.
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    // Sessão já encerrada pela troca de senha.
  }
  redirect("/login?senha=alterada");
}
