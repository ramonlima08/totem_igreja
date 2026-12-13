"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";

import {
  EDITABLE_KINDS,
  newSection,
  PAGE_LIMITS,
  SECTION_KIND_LABEL,
  type ContactData,
  type PageSection,
} from "@/modules/content/domain/page";
import { Button } from "@/shared/ui/button";

import { savePageAction } from "./actions";

type Props = { slug: string; moduleSlug: string; initial: PageSection[]; canEdit: boolean };

const control =
  "block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset ring-brand-100 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-surface";

export function PageEditor({ slug, moduleSlug, initial, canEdit }: Props) {
  const [sections, setSections] = useState<PageSection[]>(initial);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const update = (next: PageSection[]) => {
    setSections(next);
    setDirty(true);
    setSaved(false);
  };
  const patch = (index: number, change: Partial<PageSection>) =>
    update(sections.map((section, position) => (position === index ? { ...section, ...change } : section)));
  const move = (index: number, delta: -1 | 1) => {
    const next = [...sections];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    update(next);
  };

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await savePageAction(slug, moduleSlug, sections);
      if (result.ok) {
        setDirty(false);
        setSaved(true);
      } else setError({ message: result.message, field: result.field });
    });
  }

  const errorIndex = error?.field?.startsWith("sections.") ? Number(error.field.split(".")[1]) : null;

  return (
    <div className="space-y-4">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver esta página, mas não tem permissão para alterá-la. Fale com o responsável pela igreja.
        </p>
      ) : null}

      {sections.length === 0 ? <p className="rounded-card bg-white p-10 text-center text-muted">A página ainda está vazia.</p> : null}

      <ol className="space-y-4">
        {sections.map((section, index) => (
          <li
            key={section.id ?? `novo-${index}`}
            className={`rounded-card bg-white p-5 shadow-sm ring-1 ${errorIndex === index ? "ring-2 ring-red-400" : "ring-brand-100/60"} ${
              section.visible ? "" : "opacity-75"
            }`}
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                {index + 1}. {SECTION_KIND_LABEL[section.kind]}
              </span>
              {!section.visible ? <span className="text-xs font-bold text-muted">Oculto no totem</span> : null}
              {canEdit ? (
                <span className="ml-auto flex gap-1">
                  <IconButton label="Subir" disabled={index === 0 || pending} onClick={() => move(index, -1)} icon={ChevronUp} />
                  <IconButton label="Descer" disabled={index === sections.length - 1 || pending} onClick={() => move(index, 1)} icon={ChevronDown} />
                  <IconButton
                    label={section.visible ? "Ocultar no totem" : "Mostrar no totem"}
                    disabled={pending}
                    onClick={() => patch(index, { visible: !section.visible })}
                    icon={section.visible ? EyeOff : Eye}
                  />
                  <IconButton
                    label="Remover bloco"
                    disabled={pending}
                    onClick={() => update(sections.filter((_, position) => position !== index))}
                    icon={Trash2}
                    danger
                  />
                </span>
              ) : null}
            </div>
            <fieldset disabled={!canEdit || pending}>
              <SectionFields section={section} onChange={(change) => patch(index, change)} />
            </fieldset>
          </li>
        ))}
      </ol>

      {canEdit && sections.length < PAGE_LIMITS.sections ? (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-dashed border-brand-200 p-4">
          <span className="text-sm font-semibold text-brand-800">Adicionar bloco:</span>
          {EDITABLE_KINDS.map((kind) => (
            <Button key={kind} type="button" variant="secondary" disabled={pending} onClick={() => update([...sections, newSection(kind)])}>
              <Plus className="size-4" aria-hidden="true" /> {SECTION_KIND_LABEL[kind]}
            </Button>
          ))}
        </div>
      ) : null}

      {canEdit ? (
        <div className="sticky bottom-0 -mx-2 flex flex-wrap items-center gap-3 bg-surface/95 px-2 py-4 backdrop-blur">
          <Button onClick={save} disabled={pending || !dirty}>
            {pending ? "Salvando…" : "Salvar página"}
          </Button>
          {dirty ? <span className="text-sm font-semibold text-accent-700">Alterações não salvas</span> : null}
          {saved ? (
            <span role="status" className="text-sm font-semibold text-[#23805b]">
              Página salva. Já aparece no totem.
            </span>
          ) : null}
          {error ? (
            <span role="alert" className="text-sm font-medium text-red-600">
              {error.message}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  icon: typeof Plus;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-10 items-center justify-center rounded-xl disabled:opacity-30 ${
        danger ? "text-red-600 hover:bg-red-50" : "text-brand-700 hover:bg-brand-50"
      }`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}

function SectionFields({ section, onChange }: { section: PageSection; onChange: (change: Partial<PageSection>) => void }) {
  const label = "space-y-1 text-sm font-semibold text-brand-900";
  const optional = <span className="font-normal text-muted">(opcional)</span>;

  if (section.kind === "image") {
    return <p className="text-sm text-muted">Bloco de imagem: a troca de imagens pelo painel ainda vai chegar. Você pode mudar a ordem ou ocultar.</p>;
  }

  if (section.kind === "quote") {
    return (
      <div className="grid gap-4">
        <label className={label}>
          Versículo ou citação
          <textarea rows={3} className={control} value={section.body ?? ""} maxLength={PAGE_LIMITS.quoteBody} onChange={(event) => onChange({ body: event.target.value })} />
        </label>
        <label className={label}>
          Referência {optional}
          <input className={control} value={section.title ?? ""} maxLength={PAGE_LIMITS.title} placeholder="Ex.: Mateus 18:20" onChange={(event) => onChange({ title: event.target.value })} />
        </label>
      </div>
    );
  }

  const titleField = (placeholder: string) => (
    <label className={label}>
      Título {optional}
      <input className={control} value={section.title ?? ""} maxLength={PAGE_LIMITS.title} placeholder={placeholder} onChange={(event) => onChange({ title: event.target.value })} />
    </label>
  );

  if (section.kind === "values") {
    const setItem = (index: number, change: Partial<{ title: string; text: string }>) =>
      onChange({ items: section.items.map((item, position) => (position === index ? { ...item, ...change } : item)) });
    return (
      <div className="grid gap-4">
        {titleField("Ex.: Nossos pilares")}
        <div className="space-y-3">
          {section.items.map((item, index) => (
            <div key={index} className="grid gap-2 rounded-2xl bg-surface p-3 sm:grid-cols-[1fr_2fr_auto]">
              <input
                aria-label={`Título do item ${index + 1}`}
                className={control}
                value={item.title}
                maxLength={PAGE_LIMITS.itemTitle}
                placeholder="Título (ex.: Família)"
                onChange={(event) => setItem(index, { title: event.target.value })}
              />
              <input
                aria-label={`Texto do item ${index + 1}`}
                className={control}
                value={item.text}
                maxLength={PAGE_LIMITS.itemText}
                placeholder="Frase curta"
                onChange={(event) => setItem(index, { text: event.target.value })}
              />
              <button
                type="button"
                aria-label={`Remover item ${index + 1}`}
                onClick={() => onChange({ items: section.items.filter((_, position) => position !== index) })}
                className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-red-600 hover:bg-red-50"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
          ))}
          {section.items.length < PAGE_LIMITS.items ? (
            <Button type="button" variant="ghost" onClick={() => onChange({ items: [...section.items, { title: "", text: "" }] })}>
              <Plus className="size-4" aria-hidden="true" /> Adicionar item
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  if (section.kind === "contact") {
    const setContact = (key: keyof ContactData, value: string) => onChange({ contact: { ...section.contact, [key]: value || null } });
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{titleField("Ex.: Venha nos visitar")}</div>
        <label className={`${label} sm:col-span-2`}>
          Texto {optional}
          <input
            className={control}
            value={section.body ?? ""}
            maxLength={PAGE_LIMITS.contactBody}
            placeholder="Ex.: A secretaria atende de terça a sábado, das 9h às 17h."
            onChange={(event) => onChange({ body: event.target.value })}
          />
        </label>
        <label className={`${label} sm:col-span-2`}>
          Endereço
          <input className={control} value={section.contact.address ?? ""} maxLength={PAGE_LIMITS.address} onChange={(event) => setContact("address", event.target.value)} />
        </label>
        <label className={label}>
          Telefone
          <input className={control} inputMode="tel" value={section.contact.phone ?? ""} maxLength={PAGE_LIMITS.phone} onChange={(event) => setContact("phone", event.target.value)} />
        </label>
        <label className={label}>
          WhatsApp
          <input className={control} inputMode="tel" value={section.contact.whatsapp ?? ""} maxLength={PAGE_LIMITS.phone} onChange={(event) => setContact("whatsapp", event.target.value)} />
        </label>
        <label className={`${label} sm:col-span-2`}>
          E-mail
          <input className={control} type="email" value={section.contact.email ?? ""} maxLength={PAGE_LIMITS.email} onChange={(event) => setContact("email", event.target.value)} />
        </label>
        <p className="text-xs text-muted sm:col-span-2">Preencha só o que a igreja usa; campos vazios não aparecem no totem.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {titleField("Ex.: Quem somos")}
      <label className={label}>
        Texto
        <textarea rows={5} className={control} value={section.body ?? ""} maxLength={PAGE_LIMITS.textBody} onChange={(event) => onChange({ body: event.target.value })} />
      </label>
    </div>
  );
}
