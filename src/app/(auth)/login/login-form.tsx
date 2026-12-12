"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/field";

import { signIn, type SignInState } from "../actions";

const initialState: SignInState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <TextField
        id="email"
        label="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.email}
        required
      />
      <TextField id="password" label="Senha" type="password" autoComplete="current-password" required />

      <p aria-live="polite" className="min-h-5 text-sm font-medium text-red-600">
        {state.error}
      </p>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
