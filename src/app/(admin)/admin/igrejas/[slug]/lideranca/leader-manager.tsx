"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { useState, useTransition } from "react";

import type { LeaderBoard } from "@/modules/content/application/leaders";
import { LEADER_LIMITS, type Leader, type LeaderInput } from "@/modules/content/domain/leader";
import { Button } from "@/shared/ui/button";

import { ImageField, type ImageValue } from "../_media/image-field";

import { deleteLeaderAction, moveLeaderAction, saveLeaderAction, type LeaderActionResult } from "./actions";

type Editing = { id: string | null; initial: LeaderInput; photo: ImageValue } | null;

const inputOf = (leader: Leader): LeaderInput => ({
  name: leader.name,
  roleTitle: leader.roleTitle,
  bio: leader.bio,
  active: leader.active,
  photoMediaId: leader.photo?.id ?? null,
});

export function LeaderManager({ slug, board }: { slug: string; board: LeaderBoard }) {
  const { leaders, canEdit } = board;
  const [editing, setEditing] = useState<Editing>(null);

  return (
    <div className="space-y-5">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver a liderança, mas não tem permissão para alterá-la. Fale com o responsável pela igreja.
        </p>
      ) : null}
      {canEdit && !editing ? (
        <Button onClick={() => setEditing({ id: null, initial: { name: "", roleTitle: null, bio: null, active: true, photoMediaId: null }, photo: null })}>
          <Plus className="size-4" aria-hidden="true" /> Adicionar pessoa
        </Button>
      ) : null}
      {editing ? (
        <LeaderForm
          key={editing.id ?? "novo"}
          slug={slug}
          id={editing.id}
          initial={editing.initial}
          initialPhoto={editing.photo}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {leaders.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">Ninguém cadastrado ainda.</p>
      ) : (
        <ol className="space-y-3">
          {leaders.map((leader, index) => (
            <LeaderRow
              key={leader.id}
              slug={slug}
              leader={leader}
              first={index === 0}
              last={index === leaders.length - 1}
              canEdit={canEdit}
              onEdit={() => {
                setEditing({ id: leader.id, initial: inputOf(leader), photo: leader.photo });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

function LeaderRow({
  slug,
  leader,
  first,
  last,
  canEdit,
  onEdit,
}: {
  slug: string;
  leader: Leader;
  first: boolean;
  last: boolean;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<LeaderActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  }
  const arrow = "inline-flex size-9 items-center justify-center rounded-lg text-brand-700 hover:bg-brand-50 disabled:opacity-30";

  return (
    <li className={`rounded-card bg-white p-4 shadow-sm ring-1 ring-brand-100/60 ${leader.active ? "" : "opacity-70"} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex items-start gap-3">
        {canEdit ? (
          <div className="flex flex-col">
            <button type="button" aria-label="Subir" className={arrow} disabled={first || pending} onClick={() => run(() => moveLeaderAction(slug, leader.id, "up"))}>
              <ChevronUp className="size-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Descer" className={arrow} disabled={last || pending} onClick={() => run(() => moveLeaderAction(slug, leader.id, "down"))}>
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
        {leader.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio
          <img src={leader.photo.url} alt="" className="size-12 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <UserRound className="size-6" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-bold text-brand-900">{leader.name}</p>
          {leader.roleTitle ? <p className="text-sm font-semibold text-accent-700">{leader.roleTitle}</p> : null}
          {leader.bio ? <p className="mt-1 line-clamp-3 text-sm text-muted">{leader.bio}</p> : null}
          {!leader.active ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-muted">
              <EyeOff className="size-3.5" aria-hidden="true" /> Oculto no totem
            </p>
          ) : null}
        </div>
      </div>

      {canEdit ? (
        confirming ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="flex-1 font-semibold text-red-800">Excluir {leader.name}? Não dá para desfazer.</span>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteLeaderAction(slug, leader.id))}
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
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                run(() => saveLeaderAction(slug, leader.id, { ...inputOf(leader), active: !leader.active }))
              }
            >
              {leader.active ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {leader.active ? "Ocultar" : "Mostrar"}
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

function LeaderForm({
  slug,
  id,
  initial,
  initialPhoto,
  onDone,
}: {
  slug: string;
  id: string | null;
  initial: LeaderInput;
  initialPhoto: ImageValue;
  onDone: () => void;
}) {
  const [values, setValues] = useState<LeaderInput>(initial);
  const [photo, setPhoto] = useState<ImageValue>(initialPhoto);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof LeaderInput>(key: K, value: LeaderInput[K]) => setValues((current) => ({ ...current, [key]: value }));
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
      const result = await saveLeaderAction(slug, id, { ...values, photoMediaId: photo?.id ?? null });
      if (result.ok) onDone();
      else setError({ message: result.message, field: result.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-card bg-white p-6 shadow-sm ring-2 ring-brand-200">
      <p className="mb-4 text-lg font-extrabold text-brand-800">{id ? "Editar pessoa" : "Adicionar pessoa"}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Nome
          <input className={control("name")} value={values.name} maxLength={LEADER_LIMITS.name} placeholder="Ex.: Pr. João Silva" onChange={(event) => set("name", event.target.value)} autoFocus />
          {fieldError("name")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Cargo / função <span className="font-normal text-muted">(opcional)</span>
          <input
            className={control("roleTitle")}
            value={values.roleTitle ?? ""}
            maxLength={LEADER_LIMITS.roleTitle}
            placeholder="Ex.: Pastor presidente"
            onChange={(event) => set("roleTitle", event.target.value || null)}
          />
          {fieldError("roleTitle")}
        </label>
        <div className="sm:col-span-2">
          <ImageField slug={slug} label="Foto" shape="circle" value={photo} onChange={setPhoto} disabled={pending} />
        </div>
        <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
          Mini bio <span className="font-normal text-muted">(opcional)</span>
          <textarea
            rows={3}
            className={control("bio")}
            value={values.bio ?? ""}
            maxLength={LEADER_LIMITS.bio}
            onChange={(event) => set("bio", event.target.value || null)}
          />
          {fieldError("bio")}
        </label>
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
          {pending ? "Salvando…" : id ? "Salvar alterações" : "Adicionar"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
