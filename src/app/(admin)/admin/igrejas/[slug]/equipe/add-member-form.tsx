"use client";

import { Check, Copy, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { NAME_MAX, ROLE_DESCRIPTION, type AssignableRole } from "@/modules/team/domain/team";
import { Button } from "@/shared/ui/button";

import { addMemberAction } from "./actions";

type Created = { email: string; password: string };

export function AddMemberForm({ slug, canAddAdmin }: { slug: string; canAddAdmin: boolean }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AssignableRole>("editor");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const control = (field: string) =>
    `block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none ${
      error?.field === field ? "ring-red-400" : "ring-brand-100"
    }`;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setCreated(null);
    setAdded(null);
    setCopied(false);
    startTransition(async () => {
      const result = await addMemberAction(slug, { email, name: name.trim() || null, role });
      if (!result.ok) {
        setError({ message: result.message, field: result.field });
        return;
      }
      if (result.temporaryPassword) setCreated({ email: result.email ?? email, password: result.temporaryPassword });
      else setAdded(result.email ?? email);
      setEmail("");
      setName("");
    });
  }

  return (
    <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
      <p className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
        <UserPlus className="size-5" aria-hidden="true" /> Adicionar pessoa
      </p>
      <p className="mt-1 text-sm text-muted">
        Se a pessoa ainda não tem conta, o sistema cria uma com senha provisória para você repassar.
      </p>

      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 md:grid-cols-[1.2fr_1fr_auto]">
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          E-mail
          <input type="email" className={control("email")} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="pessoa@exemplo.com" />
          {error?.field === "email" ? <span className="block font-normal text-red-600">{error.message}</span> : null}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Nome <span className="font-normal text-muted">(para conta nova)</span>
          <input className={control("name")} value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} placeholder="Nome e sobrenome" />
          {error?.field === "name" ? <span className="block font-normal text-red-600">{error.message}</span> : null}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Papel
          <select className={control("role")} value={role} onChange={(event) => setRole(event.target.value as AssignableRole)}>
            <option value="editor">Editor</option>
            {canAddAdmin ? <option value="admin">Administrador</option> : null}
          </select>
        </label>
        <p className="text-sm text-muted md:col-span-2">{ROLE_DESCRIPTION[role]}</p>
        <Button type="submit" disabled={pending || !email.trim()} className="md:self-start">
          {pending ? "Adicionando…" : "Adicionar"}
        </Button>
      </form>

      {error && !error.field ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error.message}
        </p>
      ) : null}

      {added ? (
        <p role="status" className="mt-4 rounded-xl bg-[#ecf7f1] p-4 text-sm font-semibold text-[#23805b]">
          {added} já tinha conta e agora faz parte da equipe. Ela entra com a senha que já usa.
        </p>
      ) : null}

      {created ? (
        <div role="status" className="mt-4 rounded-2xl bg-accent-50 p-5 ring-1 ring-accent-200">
          <p className="font-bold text-accent-900">Conta criada para {created.email}</p>
          <p className="mt-1 text-sm text-accent-900/80">
            Envie o endereço do painel, o e-mail e esta senha provisória para a pessoa. Ela deve trocar a senha no
            primeiro acesso (menu “Alterar senha”). <strong>Esta senha não aparece de novo.</strong>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="rounded-xl bg-white px-4 py-2.5 font-mono text-lg font-bold tracking-wider text-brand-900 ring-1 ring-accent-200">
              {created.password}
            </code>
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(created.password);
                setCopied(true);
              }}
            >
              {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copiada" : "Copiar"}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
