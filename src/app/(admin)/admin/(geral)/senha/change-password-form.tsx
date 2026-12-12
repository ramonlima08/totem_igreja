"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/field";

import { changePassword, type ChangePasswordState } from "./actions";

const initialState: ChangePasswordState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <TextField
        id="currentPassword"
        name="currentPassword"
        label="Senha atual"
        type="password"
        autoComplete="current-password"
        required
        error={errors.currentPassword}
        aria-invalid={errors.currentPassword ? true : undefined}
      />
      <TextField
        id="newPassword"
        name="newPassword"
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        hint="Pelo menos 8 caracteres. Misture letras, números e símbolos. Depois da troca, você entra de novo."
        error={errors.newPassword}
        aria-invalid={errors.newPassword ? true : undefined}
      />
      <TextField
        id="confirmPassword"
        name="confirmPassword"
        label="Confirme a nova senha"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword}
        aria-invalid={errors.confirmPassword ? true : undefined}
      />

      <p aria-live="polite" className="min-h-5 text-sm font-medium text-red-600">
        {state.error}
      </p>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Salvando…" : "Alterar senha"}
      </Button>
    </form>
  );
}
