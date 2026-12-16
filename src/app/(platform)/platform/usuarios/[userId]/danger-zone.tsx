"use client";

import { useState, useTransition } from "react";

import { Button } from "@/shared/ui/button";

import { deleteUserAction } from "../actions";
import { Card, ErrorText } from "./card";

export function DangerZone({ userId, name }: { userId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      // Em caso de sucesso a action redireciona para a lista.
      const result = await deleteUserAction(userId);
      if (!result.ok) setError(result.message);
      setConfirming(false);
    });
  }

  return (
    <Card title="Remover usuário" description="Apaga a conta e tira a pessoa de todas as igrejas. Não dá para desfazer; para só bloquear o acesso, desative a conta.">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
          <span className="flex-1 font-semibold text-red-800">Remover {name} de vez? Esta ação não pode ser desfeita.</span>
          <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
            Cancelar
          </Button>
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Removendo…" : "Remover de vez"}
          </button>
        </div>
      ) : (
        <Button variant="secondary" className="text-red-700" onClick={() => setConfirming(true)}>
          Remover usuário
        </Button>
      )}
      <ErrorText message={error} />
    </Card>
  );
}
