"use client";

import { useState, useTransition } from "react";

import { NAME_MAX } from "@/modules/users/domain/user";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/field";

import { updateUserAction } from "../actions";
import { Card, ErrorText } from "./card";

export function ProfileForm({ userId, name: initialName, email: initialEmail }: { userId: string; name: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const changed = name !== initialName || email !== initialEmail;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await updateUserAction(userId, { name, email });
      if (!result.ok) setError({ message: result.message, field: result.field });
      else setSaved(true);
    });
  }

  return (
    <Card title="Dados" description="Nome e e-mail usados para entrar no painel.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="name" label="Nome" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} error={error?.field === "name" ? error.message : undefined} />
          <TextField id="email" label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error?.field === "email" ? error.message : undefined} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || !changed}>
            {pending ? "Salvando…" : "Salvar"}
          </Button>
          {saved && !changed ? <span role="status" className="text-sm font-semibold text-[#23805b]">Dados salvos.</span> : null}
        </div>
      </form>
      <ErrorText message={error && !error.field ? error.message : null} />
    </Card>
  );
}
