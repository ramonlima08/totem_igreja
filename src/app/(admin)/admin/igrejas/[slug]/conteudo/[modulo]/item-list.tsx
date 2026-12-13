"use client";

import { CalendarDays, MapPin, MonitorPlay, Users } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { isFinished, ITEM_STATUS_LABEL, type ItemStatus, type ItemSummary } from "@/modules/content/domain/item";
import { Button, buttonClasses } from "@/shared/ui/button";
import { THEME_GRADIENT } from "@/shared/ui/event-themes";

import { deleteItemAction, setItemStatusAction, type ItemActionResult } from "./actions";
import { formatMoment, formatPeriod } from "./format";

type Props = {
  slug: string;
  moduleSlug: string;
  items: ItemSummary[];
  canEdit: boolean;
  timeZone: string;
  /** Instante da renderização no servidor (evita diferença de relógio na hidratação). */
  now: string;
};

export function ItemList({ slug, moduleSlug, items, canEdit, timeZone, now }: Props) {
  const moment = new Date(now);
  const live = items.filter((item) => item.status === "published" && !isFinished(item, moment));
  const drafts = items.filter((item) => item.status === "draft");
  const past = items.filter((item) => item.status === "archived" || (item.status === "published" && isFinished(item, moment)));

  if (items.length === 0) {
    return <p className="rounded-card bg-white p-10 text-center text-muted">Nada cadastrado ainda.</p>;
  }

  const group = (title: string, list: ItemSummary[], hint?: string) =>
    list.length > 0 ? (
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-brand-800">
          {title} <span className="text-sm font-semibold text-muted">({list.length})</span>
        </h2>
        {hint ? <p className="-mt-2 text-sm text-muted">{hint}</p> : null}
        <ul className="grid gap-3 xl:grid-cols-2">
          {list.map((item) => (
            <ItemCard key={item.id} {...{ slug, moduleSlug, item, canEdit, timeZone }} finished={isFinished(item, moment)} />
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className="space-y-8">
      {group("No totem", live)}
      {group("Rascunhos", drafts, "Ainda não aparecem no totem. Publique quando estiver pronto.")}
      {group("Encerrados e arquivados", past, "Já passaram ou foram arquivados; as inscrições continuam guardadas.")}
    </div>
  );
}

function ItemCard({
  slug,
  moduleSlug,
  item,
  canEdit,
  timeZone,
  finished,
}: Omit<Props, "items" | "now"> & { item: ItemSummary; finished: boolean }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ItemActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
      else setConfirming(false);
    });
  }
  const setStatus = (status: ItemStatus) => run(() => setItemStatusAction(slug, moduleSlug, item.id, status));

  const period = formatPeriod(item.startsAt, item.endsAt, timeZone);
  const statusLabel = item.status === "published" && finished ? "Encerrado" : ITEM_STATUS_LABEL[item.status];
  const statusTone =
    item.status === "published" && !finished ? "bg-brand-50 text-brand-700" : item.status === "draft" ? "bg-accent-50 text-accent-800" : "bg-surface text-muted";
  const enrollment = !item.enrollmentOpen
    ? "Inscrições fechadas"
    : item.enrollmentUntil
      ? `Inscrições até ${formatMoment(item.enrollmentUntil, timeZone)}`
      : "Inscrições abertas";
  const spots =
    item.capacity !== null
      ? item.enrolled !== null
        ? `${item.enrolled} de ${item.capacity} vagas`
        : `${item.capacity} vagas`
      : item.enrolled !== null
        ? `${item.enrolled} inscrito${item.enrolled === 1 ? "" : "s"}`
        : "Vagas ilimitadas";

  return (
    <li className={`overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-brand-100/60 ${pending ? "animate-pulse" : ""}`}>
      <div className={`h-2 bg-linear-to-r ${THEME_GRADIENT[item.theme]}`} aria-hidden="true" />
      <div className="p-5">
        <div className="flex flex-wrap items-start gap-2">
          <p className="min-w-0 flex-1 text-lg font-bold text-brand-900">{item.title}</p>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusTone}`}>{statusLabel}</span>
        </div>
        {item.summary ? <p className="mt-1 text-sm text-muted">{item.summary}</p> : null}

        <ul className="mt-3 space-y-1 text-sm text-ink/80">
          {period ? (
            <li className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" /> {period}
            </li>
          ) : null}
          {item.sessionCount > 0 ? (
            <li className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
              {item.sessionCount} turma{item.sessionCount === 1 ? "" : "s"} / horário{item.sessionCount === 1 ? "" : "s"}
            </li>
          ) : null}
          {item.location ? (
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" /> {item.location}
            </li>
          ) : null}
          <li className="flex items-start gap-2">
            <Users className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" /> {enrollment} · {spots}
          </li>
          {item.showInStandby ? (
            <li className="flex items-start gap-2 font-semibold text-accent-700">
              <MonitorPlay className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Destaque na tela de descanso
            </li>
          ) : null}
        </ul>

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
                onClick={() => run(() => deleteItemAction(slug, moduleSlug, item.id))}
                className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
              >
                Excluir
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-100/60 pt-3">
              <Link href={`/admin/igrejas/${slug}/conteudo/${moduleSlug}/${item.id}`} className={buttonClasses("secondary")}>
                Editar
              </Link>
              {item.status === "draft" ? (
                <Button variant="secondary" disabled={pending} onClick={() => setStatus("published")}>
                  Publicar
                </Button>
              ) : null}
              {item.status === "published" ? (
                <Button variant="secondary" disabled={pending} onClick={() => setStatus("archived")}>
                  Arquivar
                </Button>
              ) : null}
              {item.status === "archived" ? (
                <Button variant="secondary" disabled={pending} onClick={() => setStatus("draft")}>
                  Voltar para rascunho
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
                Excluir
              </Button>
            </div>
          )
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    </li>
  );
}
