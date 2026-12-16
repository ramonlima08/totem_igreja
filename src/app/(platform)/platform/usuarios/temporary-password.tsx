"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/shared/ui/button";

/** Senha provisória mostrada uma única vez para o super admin repassar. */
export function TemporaryPassword({ title, password }: { title: string; password: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="rounded-2xl bg-accent-50 p-5 ring-1 ring-accent-200">
      <p className="font-bold text-accent-900">{title}</p>
      <p className="mt-1 text-sm text-accent-900/80">
        Envie o endereço do painel, o e-mail e esta senha provisória para a pessoa. Ela deve trocar a senha no primeiro
        acesso (menu “Alterar senha”). <strong>Esta senha não aparece de novo.</strong>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-xl bg-white px-4 py-2.5 font-mono text-lg font-bold tracking-wider text-brand-900 ring-1 ring-accent-200">
          {password}
        </code>
        <Button
          type="button"
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(password);
            setCopied(true);
          }}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? "Copiada" : "Copiar"}
        </Button>
      </div>
    </div>
  );
}
