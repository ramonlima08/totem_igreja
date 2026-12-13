"use client";

import { useState, useTransition } from "react";

import {
  ENROLLMENT_LABEL,
  ENROLLMENT_STATUSES,
  NOTE_MAX,
  STATUS_LABEL,
  SUBMISSION_STATUSES,
  type EnrollmentStatus,
  type SubmissionStatus,
} from "@/modules/inbox/domain/inbox";
import { Button } from "@/shared/ui/button";

import { addNoteAction, setEnrollmentAction, setStatusAction, type InboxActionResult } from "../actions";

type Props = { slug: string; id: string; status: SubmissionStatus; enrollmentStatus: EnrollmentStatus | null };

export function EntryActions({ slug, id, status, enrollmentStatus }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");

  function run(action: () => Promise<InboxActionResult>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) after?.();
      else setError(result.message);
    });
  }

  const segment = (active: boolean) =>
    `min-h-11 flex-1 rounded-xl px-3 text-sm font-semibold ring-1 transition ${
      active ? "bg-brand-500 text-white ring-brand-500" : "bg-white text-brand-800 ring-brand-100 hover:bg-brand-50 disabled:opacity-60"
    }`;

  return (
    <div className="space-y-5">
      <section className="rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60">
        <p className="mb-3 font-bold text-brand-800">Situação</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Situação">
          {SUBMISSION_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={status === option}
              disabled={pending || status === option}
              onClick={() => run(() => setStatusAction(slug, id, option))}
              className={segment(status === option)}
            >
              {STATUS_LABEL[option]}
            </button>
          ))}
        </div>

        {enrollmentStatus ? (
          <>
            <p className="mt-5 mb-3 font-bold text-brand-800">Inscrição</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Inscrição">
              {ENROLLMENT_STATUSES.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={enrollmentStatus === option}
                  disabled={pending || enrollmentStatus === option}
                  onClick={() => run(() => setEnrollmentAction(slug, id, option))}
                  className={segment(enrollmentStatus === option)}
                >
                  {ENROLLMENT_LABEL[option]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Cancelar ou mover para a lista de espera libera a vaga no totem.</p>
          </>
        ) : null}
      </section>

      <form
        className="rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => addNoteAction(slug, id, note), () => setNote(""));
        }}
      >
        <label className="block space-y-2 font-bold text-brand-800">
          Anotação da equipe
          <textarea
            rows={3}
            value={note}
            maxLength={NOTE_MAX}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ex.: Liguei e marquei a visita para sábado."
            className="block w-full rounded-xl border-0 bg-white px-4 py-2.5 font-normal text-ink ring-1 ring-inset ring-brand-100 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </label>
        <Button type="submit" className="mt-3" disabled={pending || !note.trim()}>
          {pending ? "Salvando…" : "Adicionar anotação"}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
