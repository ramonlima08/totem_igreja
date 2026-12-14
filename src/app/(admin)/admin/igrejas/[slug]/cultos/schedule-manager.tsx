"use client";

import { Clock3, Eye, EyeOff, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import type { ScheduleBoard } from "@/modules/content/application/list-schedules";
import { SCHEDULE_LIMITS, type Schedule, type ScheduleInput } from "@/modules/content/domain/schedule";
import { WEEKDAYS } from "@/shared/kernel/weekdays";
import { Button } from "@/shared/ui/button";

import { COVER_HINT } from "../_media/hints";
import { ImageField, type ImageValue } from "../_media/image-field";

import { deleteScheduleAction, saveScheduleAction, type ScheduleActionResult } from "./actions";

type Editing = { id: string | null; initial: ScheduleInput; cover: ImageValue } | null;

const EMPTY: ScheduleInput = {
  title: "",
  weekday: 0,
  startTime: "19:00",
  endTime: null,
  location: null,
  description: null,
  active: true,
  coverMediaId: null,
};

const inputOf = ({ title, weekday, startTime, endTime, location, description, active, cover }: Schedule): ScheduleInput => ({
  title,
  weekday,
  startTime,
  endTime,
  location,
  description,
  active,
  coverMediaId: cover?.id ?? null,
});

/** "19:30" → "19h30"; "18:00" → "18h" */
const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  return minutes === "00" ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
};

export function ScheduleManager({ slug, board }: { slug: string; board: ScheduleBoard }) {
  const [editing, setEditing] = useState<Editing>(null);
  const { schedules, canEdit } = board;
  const days = WEEKDAYS.map((label, weekday) => ({ label, weekday, items: schedules.filter((item) => item.weekday === weekday) })).filter(
    (day) => day.items.length > 0,
  );

  return (
    <div className="space-y-6">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver os cultos, mas não tem permissão para alterá-los. Fale com o responsável pela igreja.
        </p>
      ) : null}

      {canEdit && !editing ? (
        <Button onClick={() => setEditing({ id: null, initial: EMPTY, cover: null })}>
          <Plus className="size-4" aria-hidden="true" /> Novo culto
        </Button>
      ) : null}

      {editing ? (
        <ScheduleForm
          key={editing.id ?? "novo"}
          slug={slug}
          id={editing.id}
          initial={editing.initial}
          initialCover={editing.cover}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {days.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">Nenhum culto cadastrado ainda.</p>
      ) : (
        days.map((day) => (
          <section key={day.weekday}>
            <h2 className="mb-3 text-lg font-extrabold text-brand-800">{day.label}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {day.items.map((item) => (
                <ScheduleCard
                  key={item.id}
                  slug={slug}
                  item={item}
                  canEdit={canEdit}
                  onEdit={() => {
                    setEditing({ id: item.id, initial: inputOf(item), cover: item.cover });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function ScheduleCard({ slug, item, canEdit, onEdit }: { slug: string; item: Schedule; canEdit: boolean; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ScheduleActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  }

  const { id } = item;
  const input = inputOf(item);

  return (
    <li className={`rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60 ${item.active ? "" : "opacity-70"} ${pending ? "animate-pulse" : ""}`}>
      {item.cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio
        <img src={item.cover.url} alt="" className="mb-4 aspect-video w-full rounded-xl bg-brand-950 object-contain" />
      ) : null}
      <div className="flex items-start gap-4">
        <span className="flex min-w-20 flex-col items-center rounded-2xl bg-brand-500 px-3 py-2 text-white">
          <Clock3 className="size-4 opacity-80" aria-hidden="true" />
          <span className="text-xl font-extrabold">{formatTime(item.startTime)}</span>
          {item.endTime ? <span className="text-xs text-brand-100">até {formatTime(item.endTime)}</span> : null}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-brand-900">{item.title}</p>
          {item.description ? <p className="mt-0.5 text-sm text-muted">{item.description}</p> : null}
          {item.location ? (
            <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-brand-600">
              <MapPin className="size-3.5" aria-hidden="true" /> {item.location}
            </p>
          ) : null}
          <p className={`mt-2 inline-flex items-center gap-1 text-xs font-bold ${item.active ? "text-brand-600" : "text-muted"}`}>
            {item.active ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            {item.active ? "No totem" : "Oculto no totem"}
          </p>
        </div>
      </div>

      {canEdit ? (
        confirming ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="flex-1 font-semibold text-red-800">Excluir “{item.title}”? Não dá para desfazer.</span>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteScheduleAction(slug, id))}
              className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
            >
              Excluir
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-100/60 pt-3">
            <Button variant="secondary" onClick={onEdit} disabled={pending}>
              <Pencil className="size-4" aria-hidden="true" /> Editar
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(() => saveScheduleAction(slug, id, { ...input, active: !item.active }))}>
              {item.active ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {item.active ? "Ocultar" : "Mostrar"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
              <Trash2 className="size-4" aria-hidden="true" /> Excluir
            </Button>
          </div>
        )
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function ScheduleForm({
  slug,
  id,
  initial,
  initialCover,
  onDone,
}: {
  slug: string;
  id: string | null;
  initial: ScheduleInput;
  initialCover: ImageValue;
  onDone: () => void;
}) {
  const [values, setValues] = useState<ScheduleInput>(initial);
  const [cover, setCover] = useState<ImageValue>(initialCover);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof ScheduleInput>(key: K, value: ScheduleInput[K]) => setValues((current) => ({ ...current, [key]: value }));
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
      const result = await saveScheduleAction(slug, id, { ...values, coverMediaId: cover?.id ?? null });
      if (result.ok) onDone();
      else setError({ message: result.message, field: result.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-card bg-white p-6 shadow-sm ring-2 ring-brand-200">
      <p className="mb-4 text-lg font-extrabold text-brand-800">{id ? "Editar culto" : "Novo culto"}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
          Nome do culto
          <input
            className={control("title")}
            value={values.title}
            maxLength={SCHEDULE_LIMITS.title}
            placeholder="Ex.: Culto da Família"
            onChange={(event) => set("title", event.target.value)}
            autoFocus
          />
          {fieldError("title")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Dia da semana
          <select className={control("weekday")} value={values.weekday} onChange={(event) => set("weekday", Number(event.target.value))}>
            {WEEKDAYS.map((label, weekday) => (
              <option key={label} value={weekday}>
                {label}
              </option>
            ))}
          </select>
          {fieldError("weekday")}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Início
            <input type="time" className={control("startTime")} value={values.startTime} onChange={(event) => set("startTime", event.target.value)} />
            {fieldError("startTime")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Término <span className="font-normal text-muted">(opcional)</span>
            <input
              type="time"
              className={control("endTime")}
              value={values.endTime ?? ""}
              onChange={(event) => set("endTime", event.target.value || null)}
            />
            {fieldError("endTime")}
          </label>
        </div>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Local <span className="font-normal text-muted">(opcional)</span>
          <input
            className={control("location")}
            value={values.location ?? ""}
            maxLength={SCHEDULE_LIMITS.location}
            placeholder="Ex.: Templo principal"
            onChange={(event) => set("location", event.target.value || null)}
          />
          {fieldError("location")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Descrição <span className="font-normal text-muted">(opcional)</span>
          <input
            className={control("description")}
            value={values.description ?? ""}
            maxLength={SCHEDULE_LIMITS.description}
            placeholder="Ex.: Louvor, Palavra e Santa Ceia no 1º domingo"
            onChange={(event) => set("description", event.target.value || null)}
          />
          {fieldError("description")}
        </label>
        <div className="sm:col-span-2">
          <ImageField slug={slug} label="Capa" value={cover} onChange={setCover} hint={COVER_HINT} disabled={pending} />
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
          <input type="checkbox" className="size-5 accent-brand-500" checked={values.active} onChange={(event) => set("active", event.target.checked)} />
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
          {pending ? "Salvando…" : id ? "Salvar alterações" : "Adicionar culto"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
