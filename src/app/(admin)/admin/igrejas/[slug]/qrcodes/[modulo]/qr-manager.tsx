"use client";

import { Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Pencil, Plus, QrCode, Trash2 } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";

import type { PixKeyView, QrBoard, QrLinkView } from "@/modules/content/application/qrcodes";
import {
  LINK_KIND_HINT,
  LINK_KIND_LABEL,
  LINK_KINDS,
  PIX_KEY_TYPE_LABEL,
  PIX_KEY_TYPES,
  QR_LIMITS,
  type PixKeyInput,
  type QrLinkInput,
} from "@/modules/content/domain/qrcodes";
import { Button } from "@/shared/ui/button";

import { deleteEntryAction, moveEntryAction, savePixAction, saveLinkAction, type QrActionResult } from "./actions";

type Entity = "link" | "pix";
type Editing = { entity: "link"; id: string | null; initial: QrLinkInput } | { entity: "pix"; id: string | null; initial: PixKeyInput } | null;

const EMPTY_LINK: QrLinkInput = { label: "", kind: "instagram", value: "", active: true };
const EMPTY_PIX: PixKeyInput = { label: "", keyType: "cnpj", keyValue: "", receiverName: "", receiverCity: "", description: null, active: true };

export function QrManager({ slug, board }: { slug: string; board: QrBoard }) {
  const { module, links, pix, canEdit } = board;
  const [editing, setEditing] = useState<Editing>(null);
  const edit = (next: Editing) => {
    setEditing(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Dízimos começam pelo Pix; redes sociais, pelos links.
  const pixFirst = pix.length > 0 || (links.length === 0 && /d[ií]zimo|oferta|pix/i.test(module.title));

  const pixSection = (
    <Section
      key="pix"
      title="Chaves Pix"
      empty="Nenhuma chave Pix. O totem mostra o QR Code do Pix com o valor em aberto."
      addLabel="Adicionar chave Pix"
      canEdit={canEdit && !editing}
      onAdd={() => edit({ entity: "pix", id: null, initial: EMPTY_PIX })}
    >
      {pix.map((key, index) => (
        <EntryRow
          key={key.id}
          slug={slug}
          moduleSlug={module.slug}
          entity="pix"
          id={key.id}
          active={key.active}
          first={index === 0}
          last={index === pix.length - 1}
          canEdit={canEdit}
          qrSvg={key.qrSvg}
          onEdit={() => edit({ entity: "pix", id: key.id, initial: pixInput(key) })}
          onToggle={() => savePixAction(slug, module.slug, key.id, { ...pixInput(key), active: !key.active })}
          name={key.label}
        >
          <p className="text-sm text-muted">
            {PIX_KEY_TYPE_LABEL[key.keyType]}: <span className="font-semibold break-all text-ink">{key.keyValue}</span>
          </p>
          <p className="text-sm text-muted">
            {key.receiverName} · {key.receiverCity}
            {key.description ? ` · ${key.description}` : ""}
          </p>
          <CopyPaste value={key.copyPaste} />
        </EntryRow>
      ))}
    </Section>
  );

  const linkSection = (
    <Section
      key="links"
      title="Redes sociais e links"
      empty="Nenhum link cadastrado."
      addLabel="Adicionar link"
      canEdit={canEdit && !editing}
      onAdd={() => edit({ entity: "link", id: null, initial: EMPTY_LINK })}
    >
      {links.map((link, index) => (
        <EntryRow
          key={link.id}
          slug={slug}
          moduleSlug={module.slug}
          entity="link"
          id={link.id}
          active={link.active}
          first={index === 0}
          last={index === links.length - 1}
          canEdit={canEdit}
          qrSvg={link.qrSvg}
          onEdit={() => edit({ entity: "link", id: link.id, initial: linkInput(link) })}
          onToggle={() => saveLinkAction(slug, module.slug, link.id, { ...linkInput(link), active: !link.active })}
          name={link.label}
        >
          <p className="text-sm text-muted">
            {LINK_KIND_LABEL[link.kind]} · <span className="break-all">{link.value}</span>
          </p>
        </EntryRow>
      ))}
    </Section>
  );

  return (
    <div className="space-y-8">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver esta tela, mas não tem permissão para alterá-la. Fale com o responsável pela igreja.
        </p>
      ) : null}
      {editing?.entity === "link" ? (
        <LinkForm key={editing.id ?? "novo"} slug={slug} moduleSlug={module.slug} id={editing.id} initial={editing.initial} onDone={() => setEditing(null)} />
      ) : null}
      {editing?.entity === "pix" ? (
        <PixForm key={editing.id ?? "novo"} slug={slug} moduleSlug={module.slug} id={editing.id} initial={editing.initial} onDone={() => setEditing(null)} />
      ) : null}
      {pixFirst ? [pixSection, linkSection] : [linkSection, pixSection]}
    </div>
  );
}

const linkInput = ({ label, kind, value, active }: QrLinkView): QrLinkInput => ({ label, kind, value, active });
const pixInput = ({ label, keyType, keyValue, receiverName, receiverCity, description, active }: PixKeyView): PixKeyInput => ({
  label,
  keyType,
  keyValue,
  receiverName,
  receiverCity,
  description,
  active,
});

function Section({
  title,
  empty,
  addLabel,
  canEdit,
  onAdd,
  children,
}: {
  title: string;
  empty: string;
  addLabel: string;
  canEdit: boolean;
  onAdd: () => void;
  children: ReactNode[];
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold text-brand-800">{title}</h2>
        {canEdit ? (
          <Button variant="secondary" onClick={onAdd} className="ml-auto">
            <Plus className="size-4" aria-hidden="true" /> {addLabel}
          </Button>
        ) : null}
      </div>
      {children.length === 0 ? <p className="rounded-card bg-white p-6 text-center text-sm text-muted">{empty}</p> : <ol className="space-y-3">{children}</ol>}
    </section>
  );
}

function CopyPaste({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2 flex items-center gap-2 rounded-xl bg-surface p-2">
      <code className="min-w-0 flex-1 truncate text-xs text-muted" title={value}>
        {value}
      </code>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-bold text-brand-700 hover:bg-brand-50"
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? "Copiado" : "Copiar Pix copia e cola"}
      </button>
    </div>
  );
}

function EntryRow({
  slug,
  moduleSlug,
  entity,
  id,
  name,
  active,
  first,
  last,
  canEdit,
  qrSvg,
  onEdit,
  onToggle,
  children,
}: {
  slug: string;
  moduleSlug: string;
  entity: Entity;
  id: string;
  name: string;
  active: boolean;
  first: boolean;
  last: boolean;
  canEdit: boolean;
  qrSvg: string;
  onEdit: () => void;
  onToggle: () => Promise<QrActionResult>;
  children: ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<QrActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  }
  const arrow = "inline-flex size-9 items-center justify-center rounded-lg text-brand-700 hover:bg-brand-50 disabled:opacity-30";

  return (
    <li className={`rounded-card bg-white p-4 shadow-sm ring-1 ring-brand-100/60 ${active ? "" : "opacity-70"} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex items-start gap-3">
        {canEdit ? (
          <div className="flex flex-col">
            <button type="button" aria-label="Subir" className={arrow} disabled={first || pending} onClick={() => run(() => moveEntryAction(slug, moduleSlug, entity, id, "up"))}>
              <ChevronUp className="size-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Descer" className={arrow} disabled={last || pending} onClick={() => run(() => moveEntryAction(slug, moduleSlug, entity, id, "down"))}>
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="font-bold text-brand-900">{name}</p>
          {children}
          {!active ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-muted">
              <EyeOff className="size-3.5" aria-hidden="true" /> Oculto no totem
            </p>
          ) : null}
        </div>
      </div>
      {showQr ? (
        <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-surface p-4">
          {/* SVG gerado no servidor pela biblioteca de QR Code (não vem de texto digitado). */}
          <div className="size-48 rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <p className="text-center text-xs text-muted">Aponte a câmera do celular{entity === "pix" ? " ou o app do banco" : ""} para conferir.</p>
        </div>
      ) : null}

      {confirming ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
          <span className="flex-1 font-semibold text-red-800">Excluir {name}? Não dá para desfazer.</span>
          <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
            Cancelar
          </Button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => deleteEntryAction(slug, moduleSlug, entity, id))}
            className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
          >
            Excluir
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-brand-100/60 pt-3">
          <Button variant="secondary" onClick={() => setShowQr((value) => !value)}>
            <QrCode className="size-4" aria-hidden="true" /> {showQr ? "Esconder QR Code" : "Ver QR Code"}
          </Button>
          {canEdit ? (
            <>
              <Button variant="secondary" onClick={onEdit} disabled={pending}>
                <Pencil className="size-4" aria-hidden="true" /> Editar
              </Button>
              <Button variant="secondary" disabled={pending} onClick={() => run(onToggle)}>
                {active ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                {active ? "Ocultar" : "Mostrar"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
                <Trash2 className="size-4" aria-hidden="true" /> Excluir
              </Button>
            </>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}

// ------------------------------------------------------------ formulários

type FieldError = { message: string; field?: string } | null;

function useEntryForm<T>(initial: T, save: (values: T) => Promise<QrActionResult>, onDone: () => void) {
  const [values, setValues] = useState<T>(initial);
  const [error, setError] = useState<FieldError>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof T>(key: K, value: T[K]) => setValues((current) => ({ ...current, [key]: value }));
  const control = (field: string) =>
    `block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none ${
      error?.field === field ? "ring-red-400" : "ring-brand-100"
    }`;
  const fieldError = (field: string) =>
    error?.field === field ? <span className="block text-sm font-normal text-red-600">{error.message}</span> : null;
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await save(values);
      if (result.ok) onDone();
      else setError({ message: result.message, field: result.field });
    });
  }
  return { values, set, error, pending, control, fieldError, submit };
}

function FormShell({
  title,
  error,
  pending,
  isNew,
  onSubmit,
  onCancel,
  children,
}: {
  title: string;
  error: FieldError;
  pending: boolean;
  isNew: boolean;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card bg-white p-6 shadow-sm ring-2 ring-brand-200">
      <p className="mb-4 text-lg font-extrabold text-brand-800">{title}</p>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      {error && !error.field ? (
        <p role="alert" className="mt-4 text-sm font-medium text-red-600">
          {error.message}
        </p>
      ) : null}
      <div className="mt-6 flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : isNew ? "Adicionar" : "Salvar alterações"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

const label = "space-y-1 text-sm font-semibold text-brand-900";
const optional = <span className="font-normal text-muted">(opcional)</span>;

function LinkForm({ slug, moduleSlug, id, initial, onDone }: { slug: string; moduleSlug: string; id: string | null; initial: QrLinkInput; onDone: () => void }) {
  const form = useEntryForm(initial, (values) => saveLinkAction(slug, moduleSlug, id, values), onDone);
  const { values, set } = form;
  return (
    <FormShell title={id ? "Editar link" : "Adicionar link"} error={form.error} pending={form.pending} isNew={!id} onSubmit={form.submit} onCancel={onDone}>
      <label className={label}>
        Tipo
        <select
          className={form.control("kind")}
          value={values.kind}
          onChange={(event) => {
            const kind = event.target.value as QrLinkInput["kind"];
            // Sugere o nome do tipo enquanto o nome não foi personalizado.
            const autoLabel = !values.label || values.label === LINK_KIND_LABEL[values.kind];
            set("kind", kind);
            if (autoLabel) set("label", LINK_KIND_LABEL[kind]);
          }}
        >
          {LINK_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {LINK_KIND_LABEL[kind]}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Nome no totem
        <input className={form.control("label")} value={values.label} maxLength={QR_LIMITS.label} placeholder={LINK_KIND_LABEL[values.kind]} onChange={(event) => set("label", event.target.value)} />
        {form.fieldError("label")}
      </label>
      <label className={`${label} sm:col-span-2`}>
        Endereço
        <input className={form.control("value")} value={values.value} maxLength={QR_LIMITS.linkValue} placeholder={LINK_KIND_HINT[values.kind]} onChange={(event) => set("value", event.target.value)} autoFocus />
        {form.fieldError("value")}
        <span className="block text-xs font-normal text-muted">Pode digitar só o @perfil ou o telefone: o painel completa o endereço do QR Code.</span>
      </label>
      <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
        <input type="checkbox" className="size-5 accent-brand-500" checked={values.active} onChange={(event) => set("active", event.target.checked)} />
        Mostrar no totem
      </label>
    </FormShell>
  );
}

function PixForm({ slug, moduleSlug, id, initial, onDone }: { slug: string; moduleSlug: string; id: string | null; initial: PixKeyInput; onDone: () => void }) {
  const form = useEntryForm(initial, (values) => savePixAction(slug, moduleSlug, id, values), onDone);
  const { values, set } = form;
  return (
    <FormShell title={id ? "Editar chave Pix" : "Adicionar chave Pix"} error={form.error} pending={form.pending} isNew={!id} onSubmit={form.submit} onCancel={onDone}>
      <label className={`${label} sm:col-span-2`}>
        Nome no totem
        <input className={form.control("label")} value={values.label} maxLength={QR_LIMITS.label} placeholder="Ex.: Dízimos e ofertas" onChange={(event) => set("label", event.target.value)} autoFocus />
        {form.fieldError("label")}
      </label>
      <label className={label}>
        Tipo de chave
        <select className={form.control("keyType")} value={values.keyType} onChange={(event) => set("keyType", event.target.value as PixKeyInput["keyType"])}>
          {PIX_KEY_TYPES.map((type) => (
            <option key={type} value={type}>
              {PIX_KEY_TYPE_LABEL[type]}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Chave
        <input className={form.control("keyValue")} value={values.keyValue} maxLength={77} onChange={(event) => set("keyValue", event.target.value)} />
        {form.fieldError("keyValue")}
      </label>
      <label className={label}>
        Favorecido
        <input
          className={form.control("receiverName")}
          value={values.receiverName}
          maxLength={QR_LIMITS.receiverName}
          placeholder="Como aparece no banco"
          onChange={(event) => set("receiverName", event.target.value)}
        />
        {form.fieldError("receiverName")}
      </label>
      <label className={label}>
        Cidade
        <input className={form.control("receiverCity")} value={values.receiverCity} maxLength={QR_LIMITS.receiverCity} onChange={(event) => set("receiverCity", event.target.value)} />
        {form.fieldError("receiverCity")}
      </label>
      <label className={`${label} sm:col-span-2`}>
        Descrição {optional}
        <input
          className={form.control("description")}
          value={values.description ?? ""}
          maxLength={QR_LIMITS.description}
          placeholder="Ex.: Contribua com a obra de Deus"
          onChange={(event) => set("description", event.target.value || null)}
        />
        {form.fieldError("description")}
      </label>
      <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
        <input type="checkbox" className="size-5 accent-brand-500" checked={values.active} onChange={(event) => set("active", event.target.checked)} />
        Mostrar no totem
      </label>
      <p className="text-xs text-muted sm:col-span-2">
        Depois de salvar, use “Ver QR Code” e leia com o app do banco para conferir o favorecido antes de deixar no totem.
      </p>
    </FormShell>
  );
}
