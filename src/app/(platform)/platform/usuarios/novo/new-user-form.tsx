"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { MIN_PASSWORD_LENGTH, NAME_MAX, type MemberRole, type TenantOption } from "@/modules/users/domain/user";
import { Button, buttonClasses } from "@/shared/ui/button";
import { SelectField, TextField } from "@/shared/ui/field";

import { createUserAction } from "../actions";
import { ROLE_OPTIONS } from "../labels";
import { TemporaryPassword } from "../temporary-password";

type Created = { userId: string; email: string; password: string | null };
type FieldError = { message: string; field?: string };

export function NewUserForm({ tenants }: { tenants: TenantOption[] }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [tenantId, setTenantId] = useState("");
  const [role, setRole] = useState<MemberRole>("editor");
  const [error, setError] = useState<FieldError | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [pending, startTransition] = useTransition();
  const fieldError = (field: string) => (error?.field === field ? error.message : undefined);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createUserAction({
        name,
        email,
        password: password || null,
        isSuperAdmin,
        membership: tenantId ? { tenantId, role } : null,
      });
      if (!result.ok) {
        setError({ message: result.message, field: result.field });
        return;
      }
      setCreated({ userId: result.userId!, email: email.trim().toLowerCase(), password: result.temporaryPassword ?? null });
    });
  }

  if (created) {
    return (
      <div className="space-y-6 rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60 sm:p-8">
        {created.password ? (
          <TemporaryPassword title={`Conta criada para ${created.email}`} password={created.password} />
        ) : (
          <p role="status" className="rounded-xl bg-[#ecf7f1] p-4 text-sm font-semibold text-[#23805b]">
            Conta criada para {created.email} com a senha que você definiu.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Link href={`/platform/usuarios/${created.userId}`} className={buttonClasses()}>
            Ver usuário
          </Link>
          <Link href="/platform/usuarios" className={buttonClasses("secondary")}>
            Voltar para a lista
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <Section title="Conta" description="Dados de acesso ao painel.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="name" label="Nome" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} error={fieldError("name")} required />
          <TextField id="email" label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError("email")} required />
        </div>
        <TextField
          id="password"
          label="Senha inicial (opcional)"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint={`Deixe em branco para o sistema gerar uma senha provisória. Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`}
          error={fieldError("password")}
        />
        <label htmlFor="isSuperAdmin" className="flex items-start gap-3 rounded-xl bg-surface/60 p-4 text-sm">
          <input id="isSuperAdmin" type="checkbox" aria-describedby="isSuperAdmin-hint" className="mt-0.5 size-4 accent-brand-600" checked={isSuperAdmin} onChange={(e) => setIsSuperAdmin(e.target.checked)} />
          <span>
            <span className="font-semibold text-brand-900">Super admin da plataforma</span>
            <span id="isSuperAdmin-hint" className="block text-muted">Acessa esta área, todas as igrejas e a gestão de usuários.</span>
          </span>
        </label>
      </Section>

      <Section title="Igreja (opcional)" description="Já coloca a pessoa na equipe de uma igreja.">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id="tenantId"
            label="Igreja"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            options={[{ value: "", label: "Nenhuma" }, ...tenants.map((tenant) => ({ value: tenant.id, label: tenant.name }))]}
            error={fieldError("tenantId")}
          />
          <SelectField
            id="role"
            label="Papel"
            value={role}
            disabled={!tenantId}
            onChange={(e) => setRole(e.target.value as MemberRole)}
            options={ROLE_OPTIONS}
          />
        </div>
      </Section>

      {error && !error.field ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Criando…" : "Criar usuário"}
        </Button>
        <Link href="/platform/usuarios" className={buttonClasses("secondary")}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60 sm:p-8">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-lg font-bold text-brand-800">{title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted">{description}</p>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}
