"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ITEM_LIMITS, type ItemInput, type ItemSession } from "@/modules/content/domain/item";
import { EVENT_THEME_LABEL, EVENT_THEMES } from "@/shared/kernel/event-themes";
import { WEEKDAYS } from "@/shared/kernel/weekdays";
import { Button, buttonClasses } from "@/shared/ui/button";
import { THEME_GRADIENT } from "@/shared/ui/event-themes";

import { COVER_HINT } from "../../_media/hints";
import { ImageField, type ImageValue } from "../../_media/image-field";
import { saveItemAction } from "./actions";

type Props = {
  slug: string;
  moduleSlug: string;
  moduleTitle: string;
  id: string | null;
  initial: ItemInput;
  initialCover: ImageValue;
  canEdit: boolean;
};

type FieldError = { message: string; field?: string };

const NEW_SESSION: ItemSession = { weekday: 0, startsOn: null, startTime: "19:00", endTime: null, room: null };

const controlBase =
  "block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-surface";

export function ItemForm({ slug, moduleSlug, moduleTitle, id, initial, initialCover, canEdit }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<ItemInput>(initial);
  const [cover, setCover] = useState<ImageValue>(initialCover);
  const [error, setError] = useState<FieldError | null>(null);
  const [pending, startTransition] = useTransition();
  const listHref = `/admin/igrejas/${slug}/conteudo/${moduleSlug}`;

  const set = <K extends keyof ItemInput>(key: K, value: ItemInput[K]) => setValues((current) => ({ ...current, [key]: value }));
  const setSession = (index: number, patch: Partial<ItemSession>) =>
    set(
      "sessions",
      values.sessions.map((session, position) => (position === index ? { ...session, ...patch } : session)),
    );

  const control = (field: string) => `${controlBase} ${error?.field === field ? "ring-red-400" : "ring-brand-100"}`;
  const fieldError = (field: string) =>
    error?.field === field ? <span className="block text-sm font-normal text-red-600">{error.message}</span> : null;
  const sessionError = error?.field?.startsWith("sessions") ? error.message : null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveItemAction(slug, moduleSlug, id, { ...values, coverMediaId: cover?.id ?? null });
      if (result.ok) {
        // O Next preserva o estado da página ao navegar de volta; sem isto, "novo" reabre preenchido.
        if (!id) {
          setValues(initial);
          setCover(initialCover);
        }
        router.push(listHref);
      } else setError({ message: result.message, field: result.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <fieldset disabled={!canEdit || pending} className="space-y-6">
        <Section title="Informações">
          <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
            Título
            <input
              className={control("title")}
              value={values.title}
              maxLength={ITEM_LIMITS.title}
              placeholder="Ex.: Conferência de Jovens"
              onChange={(event) => set("title", event.target.value)}
              autoFocus={!id}
            />
            {fieldError("title")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
            Chamada curta <Optional />
            <input
              className={control("summary")}
              value={values.summary ?? ""}
              maxLength={ITEM_LIMITS.summary}
              placeholder="Aparece no card do totem"
              onChange={(event) => set("summary", event.target.value || null)}
            />
            {fieldError("summary")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
            Descrição <Optional />
            <textarea
              rows={4}
              className={control("description")}
              value={values.description ?? ""}
              maxLength={ITEM_LIMITS.description}
              placeholder="Detalhes que aparecem ao abrir o item no totem"
              onChange={(event) => set("description", event.target.value || null)}
            />
            {fieldError("description")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
            Local <Optional />
            <input
              className={control("location")}
              value={values.location ?? ""}
              maxLength={ITEM_LIMITS.location}
              placeholder="Ex.: Templo principal"
              onChange={(event) => set("location", event.target.value || null)}
            />
            {fieldError("location")}
          </label>
        </Section>

        <Section title="Quando" hint="Deixe em branco para itens sem data (ex.: ministérios). O item sai do totem depois do término.">
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Início <Optional />
            <input
              type="datetime-local"
              className={control("startsAt")}
              value={values.startsAt ?? ""}
              onChange={(event) => set("startsAt", event.target.value || null)}
            />
            {fieldError("startsAt")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Término <Optional />
            <input
              type="datetime-local"
              className={control("endsAt")}
              value={values.endsAt ?? ""}
              onChange={(event) => set("endsAt", event.target.value || null)}
            />
            {fieldError("endsAt")}
          </label>
        </Section>

        <Section title="Turmas e horários" hint="Para cursos e encontros que se repetem. Opcional.">
          <div className="space-y-3 sm:col-span-2">
            {values.sessions.map((session, index) => (
              <div key={index} className="grid gap-3 rounded-2xl bg-surface p-4 sm:grid-cols-[1fr_1fr_auto]">
                <label className="space-y-1 text-sm font-semibold text-brand-900">
                  Repete
                  <select
                    className={control(`sessions.${index}`)}
                    value={session.startsOn !== null ? "data" : String(session.weekday ?? 0)}
                    onChange={(event) =>
                      event.target.value === "data"
                        ? setSession(index, { weekday: null, startsOn: "" })
                        : setSession(index, { weekday: Number(event.target.value), startsOn: null })
                    }
                  >
                    {WEEKDAYS.map((label, weekday) => (
                      <option key={label} value={weekday}>
                        Toda {label.toLowerCase()}
                        {weekday === 0 || weekday === 6 ? "" : "-feira"}
                      </option>
                    ))}
                    <option value="data">Numa data</option>
                  </select>
                </label>
                {session.startsOn !== null ? (
                  <label className="space-y-1 text-sm font-semibold text-brand-900">
                    Data
                    <input
                      type="date"
                      className={control(`sessions.${index}`)}
                      value={session.startsOn}
                      onChange={(event) => setSession(index, { startsOn: event.target.value })}
                    />
                  </label>
                ) : (
                  <label className="space-y-1 text-sm font-semibold text-brand-900">
                    Sala <Optional />
                    <input
                      className={control(`sessions.${index}`)}
                      value={session.room ?? ""}
                      maxLength={ITEM_LIMITS.room}
                      placeholder="Ex.: Sala 3"
                      onChange={(event) => setSession(index, { room: event.target.value || null })}
                    />
                  </label>
                )}
                <button
                  type="button"
                  aria-label={`Remover turma ${index + 1}`}
                  onClick={() => set("sessions", values.sessions.filter((_, position) => position !== index))}
                  className="inline-flex min-h-11 items-center justify-center self-end rounded-xl px-3 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
                <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                  <label className="space-y-1 text-sm font-semibold text-brand-900">
                    Início
                    <input
                      type="time"
                      className={control(`sessions.${index}`)}
                      value={session.startTime}
                      onChange={(event) => setSession(index, { startTime: event.target.value })}
                    />
                  </label>
                  <label className="space-y-1 text-sm font-semibold text-brand-900">
                    Término <Optional />
                    <input
                      type="time"
                      className={control(`sessions.${index}`)}
                      value={session.endTime ?? ""}
                      onChange={(event) => setSession(index, { endTime: event.target.value || null })}
                    />
                  </label>
                </div>
                {session.startsOn !== null ? (
                  <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
                    Sala <Optional />
                    <input
                      className={control(`sessions.${index}`)}
                      value={session.room ?? ""}
                      maxLength={ITEM_LIMITS.room}
                      onChange={(event) => setSession(index, { room: event.target.value || null })}
                    />
                  </label>
                ) : null}
              </div>
            ))}
            {sessionError ? (
              <p role="alert" className="text-sm font-medium text-red-600">
                {sessionError}
              </p>
            ) : null}
            {values.sessions.length < ITEM_LIMITS.sessions ? (
              <Button type="button" variant="secondary" onClick={() => set("sessions", [...values.sessions, NEW_SESSION])}>
                <Plus className="size-4" aria-hidden="true" /> Adicionar turma ou horário
              </Button>
            ) : null}
          </div>
        </Section>

        <Section title="Inscrições">
          <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
            <input
              type="checkbox"
              className="size-5 accent-brand-500"
              checked={values.enrollmentOpen}
              onChange={(event) => set("enrollmentOpen", event.target.checked)}
            />
            Aceitar inscrições pelo totem
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Inscrições até <Optional />
            <input
              type="datetime-local"
              className={control("enrollmentUntil")}
              value={values.enrollmentUntil ?? ""}
              disabled={!values.enrollmentOpen}
              onChange={(event) => set("enrollmentUntil", event.target.value || null)}
            />
            {fieldError("enrollmentUntil")}
          </label>
          <label className="space-y-1 text-sm font-semibold text-brand-900">
            Vagas <span className="font-normal text-muted">(em branco = ilimitadas)</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={ITEM_LIMITS.capacity}
              className={control("capacity")}
              value={values.capacity ?? ""}
              disabled={!values.enrollmentOpen}
              onChange={(event) => set("capacity", event.target.value === "" ? null : Math.trunc(Number(event.target.value)))}
            />
            {fieldError("capacity")}
            {values.capacity !== null ? (
              <span className="block text-xs font-normal text-muted">
                Com vagas limitadas, o totem só aceita a inscrição quando está com internet (para confirmar a vaga).
              </span>
            ) : null}
          </label>
        </Section>

        <Section title="Aparência no totem">
          <div className="sm:col-span-2">
            <ImageField slug={slug} label="Capa" value={cover} onChange={setCover} hint={COVER_HINT} disabled={pending || !canEdit} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-semibold text-brand-900">Cor do card {cover ? <span className="font-normal text-muted">(fundo ao redor da capa)</span> : null}</p>
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Cor do card">
              {EVENT_THEMES.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  role="radio"
                  aria-checked={values.theme === theme}
                  onClick={() => set("theme", theme)}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-1.5 text-xs font-semibold ${
                    values.theme === theme ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "text-muted"
                  }`}
                >
                  <span className={`block h-12 w-20 rounded-xl bg-linear-to-br ${THEME_GRADIENT[theme]}`} aria-hidden="true" />
                  {EVENT_THEME_LABEL[theme]}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
            <input
              type="checkbox"
              className="size-5 accent-brand-500"
              checked={values.showInStandby}
              onChange={(event) => set("showInStandby", event.target.checked)}
            />
            Destacar na tela de descanso do totem
          </label>
        </Section>

        <Section title="Situação">
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            {(
              [
                ["draft", "Rascunho", "Só aparece aqui no painel"],
                ["published", "Publicado", "Aparece no totem"],
                ["archived", "Arquivado", "Sai do totem e guarda as inscrições"],
              ] as const
            ).map(([status, label, hint]) => (
              <label
                key={status}
                className={`flex min-w-44 flex-1 cursor-pointer items-start gap-3 rounded-2xl p-4 ring-1 ${
                  values.status === status ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-brand-100"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  className="mt-1 size-4 accent-brand-500"
                  checked={values.status === status}
                  onChange={() => set("status", status)}
                />
                <span>
                  <span className="block font-bold text-brand-900">{label}</span>
                  <span className="block text-sm text-muted">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </Section>
      </fieldset>

      {error && !error.field ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error.message}
        </p>
      ) : null}
      {error?.field ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          Confira o campo destacado: {error.message}
        </p>
      ) : null}

      <div className="sticky bottom-0 -mx-2 flex flex-wrap gap-2 bg-surface/95 px-2 py-4 backdrop-blur">
        {canEdit ? (
          <Button type="submit" disabled={pending}>
            {pending ? "Salvando…" : id ? "Salvar alterações" : `Adicionar em ${moduleTitle}`}
          </Button>
        ) : null}
        <Link href={listHref} className={buttonClasses("ghost")}>
          {canEdit ? "Cancelar" : "Voltar"}
        </Link>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
      <p className="text-lg font-extrabold text-brand-800">{title}</p>
      {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Optional() {
  return <span className="font-normal text-muted">(opcional)</span>;
}
