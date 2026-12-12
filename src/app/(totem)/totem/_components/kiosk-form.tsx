"use client";

import { Check, LoaderCircle, Lock } from "lucide-react";
import { useState, useTransition } from "react";

import { DEFAULT_CONTACT_FORM } from "@/modules/kiosk/domain/default-forms";
import type { KioskModule } from "@/modules/kiosk/domain/snapshot";
import type { FormField } from "@/shared/kernel/module-types";

import { submitKioskForm } from "../[slug]/actions";
import { maskPhone, uuidV4 } from "./format";
import type { Navigate } from "./kiosk-app";

type Props = {
  tenantSlug: string;
  kioskModule: KioskModule;
  itemId?: string;
  lifeGroupId?: string;
  navigate: Navigate;
};

const SUCCESS: Record<string, { title: string; message: string }> = {
  prayer: { title: "Seu pedido foi recebido", message: "Nossa equipe de intercessão vai orar por você. Deus abençoe!" },
  enrollment: { title: "Inscrição feita!", message: "Você vai receber as próximas informações pelo WhatsApp." },
  volunteer: { title: "Que alegria ter você servindo!", message: "O líder do ministério vai falar com você em breve." },
  contact: { title: "Recebemos seu contato", message: "Em breve alguém da nossa equipe vai falar com você." },
  visitor: { title: "Que bom ter você aqui!", message: "Obrigado por se apresentar. Em breve alguém da nossa equipe vai falar com você." },
};

export function KioskForm({ tenantSlug, kioskModule, itemId, lifeGroupId, navigate }: Props) {
  const item = itemId && kioskModule.type === "enrollable" ? kioskModule.items.find((entry) => entry.id === itemId) : undefined;
  const schema = item?.formSchema ?? kioskModule.formSchema ?? DEFAULT_CONTACT_FORM;
  // O id nasce no aparelho: reenviar não duplica a inscrição.
  const [submissionId] = useState(uuidV4);
  const [values, setValues] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const kind =
    kioskModule.submissionKind ?? (kioskModule.type === "enrollable" ? "enrollment" : kioskModule.type === "directory" ? "contact" : "visitor");

  function setValue(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setMissing((current) => {
      const rest = current.filter((field) => field !== name);
      if (rest.length === 0) setError(null);
      return rest;
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const empty = schema.fields.filter((field) => field.required && !values[field.name]?.trim()).map((field) => field.name);
    if (empty.length) {
      setMissing(empty);
      setError("Preencha os campos destacados.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await submitKioskForm(tenantSlug, {
        id: submissionId,
        moduleId: kioskModule.id,
        itemId,
        lifeGroupId,
        data: values,
        clientCreatedAt: new Date().toISOString(),
      }).catch(() => ({ ok: false as const, message: "Sem conexão no momento. Tente de novo em instantes." }));

      if (result.ok) navigate({ name: "success", ...(SUCCESS[kind] ?? SUCCESS.contact) });
      else setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl animate-rise space-y-6 rounded-[1.75rem] bg-white p-8 shadow-sm ring-1 ring-brand-100/70 lg:p-10">
      {schema.fields.map((field) => (
        <FieldInput key={field.name} field={field} value={values[field.name] ?? ""} invalid={missing.includes(field.name)} onChange={(value) => setValue(field.name, value)} />
      ))}

      <p className="flex items-start gap-3 rounded-2xl bg-surface p-4 text-base text-muted">
        <Lock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        Seus dados ficam só com a equipe da igreja e são usados apenas para entrarmos em contato com você.
      </p>

      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-lg font-semibold text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl bg-brand-500 text-2xl font-extrabold text-white shadow-lg shadow-brand-500/30 transition active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-8 animate-spin" aria-hidden="true" /> : <Check className="size-8" aria-hidden="true" />}
        {pending ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}

const control =
  "block w-full rounded-2xl border-0 bg-surface px-6 py-5 text-2xl text-ink ring-2 transition placeholder:text-muted/60 focus:bg-white focus:ring-brand-500 focus:outline-none";

function FieldInput({ field, value, invalid, onChange }: { field: FormField; value: string; invalid: boolean; onChange: (value: string) => void }) {
  const id = `field-${field.name}`;
  const invalidRing = invalid ? " ring-red-400 bg-red-50" : " ring-transparent";
  const label = (
    <label htmlFor={id} className="mb-2 block text-xl font-bold text-brand-900">
      {field.label}
      {field.required ? <span className="text-accent-600"> *</span> : null}
    </label>
  );

  switch (field.type) {
    case "textarea":
      return (
        <div>
          {label}
          <textarea id={id} rows={5} value={value} onChange={(event) => onChange(event.target.value)} className={control + invalidRing} aria-invalid={invalid || undefined} />
        </div>
      );
    case "select":
      return (
        <fieldset>
          <legend className="mb-3 block text-xl font-bold text-brand-900">{field.label}</legend>
          <div className="flex flex-wrap gap-3">
            {(field.options ?? []).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onChange(value === option ? "" : option)}
                aria-pressed={value === option}
                className={`min-h-touch rounded-2xl px-6 text-xl font-bold transition active:scale-95 ${
                  value === option ? "bg-brand-500 text-white" : "bg-surface text-brand-800"
                }${invalid ? " ring-2 ring-red-400" : ""}`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>
      );
    case "checkbox":
      return (
        <label className="flex min-h-touch items-center gap-4 rounded-2xl bg-surface px-6 text-xl font-semibold">
          <input type="checkbox" checked={value === "sim"} onChange={(event) => onChange(event.target.checked ? "sim" : "")} className="size-7 accent-brand-500" />
          {field.label}
        </label>
      );
    default:
      return (
        <div>
          {label}
          <input
            id={id}
            type={field.type === "phone" ? "tel" : field.type === "email" ? "email" : field.type === "date" ? "date" : "text"}
            inputMode={field.type === "phone" ? "tel" : field.type === "email" ? "email" : undefined}
            autoComplete="off"
            value={value}
            placeholder={field.type === "phone" ? "(21) 99999-9999" : undefined}
            onChange={(event) => onChange(field.type === "phone" ? maskPhone(event.target.value) : event.target.value)}
            className={control + invalidRing}
            aria-invalid={invalid || undefined}
          />
        </div>
      );
  }
}
