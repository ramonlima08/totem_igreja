"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, Monitor, Pencil, Plus, Smartphone, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import type { StandbyBoard } from "@/modules/content/application/standby";
import { STANDBY_LIMITS, type StandbySlide, type StandbySlideInput } from "@/modules/content/domain/standby";
import { FULLSCREEN_SIZE, KIOSK_ORIENTATION_LABEL, KIOSK_ORIENTATIONS, type KioskOrientation } from "@/shared/kernel/kiosk-orientation";
import { Button } from "@/shared/ui/button";

import { ImageField, type ImageValue } from "../_media/image-field";
import { deleteSlideAction, moveSlideAction, saveSlideAction, setOrientationAction, type StandbyActionResult } from "./actions";

type Editing = { id: string | null; title: string; durationS: number; active: boolean; image: ImageValue } | null;

/** Moldura com o formato da tela do totem, para ver a arte como ela vai aparecer. */
const FRAME: Record<KioskOrientation, string> = { landscape: "aspect-video w-40", portrait: "aspect-[9/16] w-24" };

const inputOf = (slide: StandbySlide): StandbySlideInput => ({
  title: slide.title,
  mediaId: slide.image.id,
  durationS: slide.durationS,
  active: slide.active,
});

export function StandbyManager({ slug, board }: { slug: string; board: StandbyBoard }) {
  const { slides, canEdit, orientation } = board;
  const [editing, setEditing] = useState<Editing>(null);

  return (
    <div className="space-y-8">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver a tela de descanso, mas só o responsável e os administradores podem alterá-la.
        </p>
      ) : null}

      <OrientationPicker slug={slug} value={orientation} canEdit={canEdit} />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-brand-800">Artes da igreja</h2>
          <p className="text-sm text-muted">
            Imagens prontas (cartazes, campanhas, avisos) que passam na tela de descanso entre as boas-vindas, o próximo culto e os
            eventos em destaque. Opcional: sem artes, o totem segue com os cards coloridos.
          </p>
        </div>

        {canEdit && !editing ? (
          <Button onClick={() => setEditing({ id: null, title: "", durationS: STANDBY_LIMITS.defaultDuration, active: true, image: null })}>
            <Plus className="size-4" aria-hidden="true" /> Adicionar arte
          </Button>
        ) : null}
        {editing ? (
          <SlideForm key={editing.id ?? "nova"} slug={slug} orientation={orientation} initial={editing} onDone={() => setEditing(null)} />
        ) : null}

        {slides.length === 0 ? (
          <p className="rounded-card bg-white p-10 text-center text-muted">Nenhuma arte cadastrada.</p>
        ) : (
          <ol className="space-y-3">
            {slides.map((slide, index) => (
              <SlideRow
                key={slide.id}
                slug={slug}
                slide={slide}
                orientation={orientation}
                first={index === 0}
                last={index === slides.length - 1}
                canEdit={canEdit}
                onEdit={() => {
                  setEditing({ id: slide.id, title: slide.title, durationS: slide.durationS, active: slide.active, image: slide.image });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function OrientationPicker({ slug, value, canEdit }: { slug: string; value: KioskOrientation; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const icons = { landscape: Monitor, portrait: Smartphone };

  function choose(orientation: KioskOrientation) {
    if (orientation === value) return;
    setError(null);
    startTransition(async () => {
      const result = await setOrientationAction(slug, orientation);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
      <h2 className="text-lg font-extrabold text-brand-800">Formato do totem</h2>
      <p className="mt-1 text-sm text-muted">
        Como a tela fica montada na igreja. Vale para o totem inteiro; deixe o tablet (Fully Kiosk) travado na mesma orientação.
      </p>
      <div className="mt-4 flex flex-wrap gap-3" role="radiogroup" aria-label="Formato do totem">
        {KIOSK_ORIENTATIONS.map((orientation) => {
          const Icon = icons[orientation];
          const selected = orientation === value;
          return (
            <button
              key={orientation}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!canEdit || pending}
              onClick={() => choose(orientation)}
              className={`flex min-w-48 items-center gap-3 rounded-2xl px-5 py-4 text-left font-semibold transition disabled:cursor-not-allowed ${
                selected ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "text-muted ring-1 ring-brand-100 hover:bg-surface"
              } ${pending ? "opacity-60" : ""}`}
            >
              <Icon className="size-8" aria-hidden="true" />
              <span>
                <span className="block text-base">{KIOSK_ORIENTATION_LABEL[orientation]}</span>
                <span className="block text-xs font-normal">Artes em {FULLSCREEN_SIZE[orientation]}</span>
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function SlideRow({
  slug,
  slide,
  orientation,
  first,
  last,
  canEdit,
  onEdit,
}: {
  slug: string;
  slide: StandbySlide;
  orientation: KioskOrientation;
  first: boolean;
  last: boolean;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<StandbyActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  }
  const arrow = "inline-flex size-9 items-center justify-center rounded-lg text-brand-700 hover:bg-brand-50 disabled:opacity-30";

  return (
    <li className={`rounded-card bg-white p-4 shadow-sm ring-1 ring-brand-100/60 ${slide.active ? "" : "opacity-70"} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex items-center gap-4">
        {canEdit ? (
          <div className="flex flex-col">
            <button type="button" aria-label="Subir" className={arrow} disabled={first || pending} onClick={() => run(() => moveSlideAction(slug, slide.id, "up"))}>
              <ChevronUp className="size-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Descer" className={arrow} disabled={last || pending} onClick={() => run(() => moveSlideAction(slug, slide.id, "down"))}>
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <span className={`shrink-0 overflow-hidden rounded-lg bg-brand-950 ring-1 ring-brand-100 ${FRAME[orientation]}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio */}
          <img src={slide.image.url} alt="" className="size-full object-contain" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-brand-900">{slide.title}</p>
          <p className="text-sm text-muted">{slide.durationS} segundos na tela</p>
          {!slide.active ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-muted">
              <EyeOff className="size-3.5" aria-hidden="true" /> Fora do totem
            </p>
          ) : null}
        </div>
      </div>

      {canEdit ? (
        confirming ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="flex-1 font-semibold text-red-800">Excluir “{slide.title}”? Não dá para desfazer.</span>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteSlideAction(slug, slide.id))}
              className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
            >
              Excluir
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-brand-100/60 pt-3">
            <Button variant="secondary" onClick={onEdit} disabled={pending}>
              <Pencil className="size-4" aria-hidden="true" /> Editar
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(() => saveSlideAction(slug, slide.id, { ...inputOf(slide), active: !slide.active }))}>
              {slide.active ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {slide.active ? "Tirar do totem" : "Mostrar no totem"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
              <Trash2 className="size-4" aria-hidden="true" /> Excluir
            </Button>
          </div>
        )
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function SlideForm({
  slug,
  orientation,
  initial,
  onDone,
}: {
  slug: string;
  orientation: KioskOrientation;
  initial: NonNullable<Editing>;
  onDone: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const control = (field: string) =>
    `block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none ${
      error?.field === field ? "ring-red-400" : "ring-brand-100"
    }`;
  const fieldError = (field: string) =>
    error?.field === field ? <span className="block text-sm font-normal text-red-600">{error.message}</span> : null;
  const label = KIOSK_ORIENTATION_LABEL[orientation].toLowerCase();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveSlideAction(slug, initial.id, {
        title: values.title,
        mediaId: values.image?.id ?? "",
        durationS: values.durationS,
        active: values.active,
      });
      if (result.ok) onDone();
      else setError({ message: result.message, field: result.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-card bg-white p-6 shadow-sm ring-2 ring-brand-200">
      <p className="mb-4 text-lg font-extrabold text-brand-800">{initial.id ? "Editar arte" : "Nova arte"}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <ImageField
            slug={slug}
            label="Imagem"
            optional={false}
            value={values.image}
            onChange={(image) => setValues((current) => ({ ...current, image }))}
            hint={`Tamanho ideal: ${FULLSCREEN_SIZE[orientation]} (totem ${label}). Em outro formato a arte aparece inteira, com o fundo da igreja ao redor.`}
            disabled={pending}
          />
          {fieldError("image")}
        </div>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Nome da arte <span className="font-normal text-muted">(para o painel)</span>
          <input
            className={control("title")}
            value={values.title}
            maxLength={STANDBY_LIMITS.title}
            placeholder="Ex.: Conferência de Jovens"
            onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
          />
          {fieldError("title")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Tempo na tela (segundos)
          <input
            type="number"
            inputMode="numeric"
            min={STANDBY_LIMITS.minDuration}
            max={STANDBY_LIMITS.maxDuration}
            className={control("durationS")}
            value={values.durationS}
            onChange={(event) => setValues((current) => ({ ...current, durationS: Number(event.target.value) }))}
          />
          {fieldError("durationS")}
        </label>
        <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
          <input
            type="checkbox"
            className="size-5 accent-brand-500"
            checked={values.active}
            onChange={(event) => setValues((current) => ({ ...current, active: event.target.checked }))}
          />
          Mostrar no totem
        </label>
      </div>
      {error && !error.field ? (
        <p role="alert" className="mt-4 text-sm font-medium text-red-600">
          {error.message}
        </p>
      ) : null}
      <div className="mt-6 flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : initial.id ? "Salvar alterações" : "Adicionar"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
