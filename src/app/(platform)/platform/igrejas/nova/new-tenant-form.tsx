"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { slugify } from "@/modules/tenancy/domain/slug";
import { Button, buttonClasses } from "@/shared/ui/button";
import { SelectField, TextField } from "@/shared/ui/field";

import { createTenantAction, type CreateTenantState } from "../actions";

type PlanOption = { value: string; label: string };

const initialState: CreateTenantState = {};

export function NewTenantForm({ plans, minPasswordLength }: { plans: PlanOption[]; minPasswordLength: number }) {
  const [state, formAction, pending] = useActionState(createTenantAction, initialState);
  const [name, setName] = useState(state.values?.name ?? "");
  const [slug, setSlug] = useState(state.values?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(state.values?.slug));
  const errors = state.errors ?? {};

  return (
    <form action={formAction} className="space-y-8" noValidate>
      <Section title="Igreja" description="Como a igreja aparece no painel e no totem.">
        <TextField
          id="name"
          label="Nome"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (!slugEdited) setSlug(slugify(event.target.value));
          }}
          error={errors.name}
          required
        />
        <TextField
          id="slug"
          label="Endereço"
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value.toLowerCase());
          }}
          hint="Letras minúsculas, números e hífen. Ex.: igreja-vida-nova"
          error={errors.slug}
          required
        />
        <SelectField
          id="planId"
          label="Plano"
          options={plans}
          defaultValue={state.values?.planId ?? plans[0]?.value}
          error={errors.planId}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="legalName" label="Razão social (opcional)" defaultValue={state.values?.legalName} error={errors.legalName} />
          <TextField id="cnpj" label="CNPJ (opcional)" inputMode="numeric" defaultValue={state.values?.cnpj} error={errors.cnpj} />
        </div>
      </Section>

      <Section
        title="Responsável"
        description="Dono da igreja no painel. Se o e-mail já tiver conta, essa pessoa só ganha acesso à nova igreja."
      >
        <TextField id="ownerEmail" label="E-mail" type="email" defaultValue={state.values?.ownerEmail} error={errors.ownerEmail} required />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="ownerName" label="Nome" defaultValue={state.values?.ownerName} hint="Para conta nova" error={errors.ownerName} />
          <TextField
            id="ownerPassword"
            label="Senha inicial"
            type="password"
            autoComplete="new-password"
            hint={`Para conta nova, mínimo ${minPasswordLength} caracteres`}
            error={errors.ownerPassword}
          />
        </div>
      </Section>

      {state.formError ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {state.formError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Cadastrando…" : "Cadastrar igreja"}
        </Button>
        <Link href="/platform/igrejas" className={buttonClasses("secondary")}>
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
