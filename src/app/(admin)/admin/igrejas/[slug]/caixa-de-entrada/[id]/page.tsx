import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { inbox } from "@/modules/inbox";
import { describeEvent, inboxFilterQuery, KIND_LABEL, parseInboxFilter } from "@/modules/inbox/domain/inbox";
import { buttonClasses } from "@/shared/ui/button";

import { formatDateTime } from "../format";
import { EnrollmentBadge, StatusBadge } from "../status-badge";
import { EntryActions } from "./entry-actions";

export const metadata: Metadata = { title: "Mensagem — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/caixa-de-entrada/[id]">;

export default function InboxEntryPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Entry params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Entry({ params, searchParams }: Props) {
  const [{ slug, id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const access = await requireChurchAccess(slug);
  const entry = await inbox.getInboxEntry(access, id);
  if (!entry) notFound();

  const timeZone = access.tenant.timezone;
  const page = Array.isArray(query.pagina) ? query.pagina[0] : query.pagina;
  const back = `/admin/igrejas/${access.tenant.slug}/caixa-de-entrada${inboxFilterQuery(parseInboxFilter(query), page ? { pagina: page } : {})}`;

  return (
    <>
      <Link href={back} className="mb-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
        ← Voltar para a caixa de entrada
      </Link>
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-extrabold text-brand-800">{entry.name}</h1>
          <StatusBadge status={entry.status} />
          {entry.enrollmentStatus ? <EnrollmentBadge status={entry.enrollmentStatus} /> : null}
        </div>
        <p className="mt-1 text-muted">
          <span className="font-semibold text-brand-700">{KIND_LABEL[entry.kind]}</span> · {entry.moduleTitle}
          {entry.target ? ` · ${entry.target}` : ""} · recebida em {formatDateTime(entry.receivedAt, timeZone)}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5">
          <section className="rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60">
            <p className="mb-3 font-bold text-brand-800">O que a pessoa preencheu</p>
            {entry.fields.length === 0 ? (
              <p className="text-sm text-muted">Nenhum campo preenchido.</p>
            ) : (
              <dl className="space-y-3">
                {entry.fields.map((field) => (
                  <div key={field.label}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{field.label}</dt>
                    <dd className="whitespace-pre-wrap text-ink">{field.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {entry.whatsapp ? (
              <a href={entry.whatsapp} target="_blank" rel="noreferrer" className={`${buttonClasses("primary")} mt-5`}>
                Chamar no WhatsApp ↗
              </a>
            ) : null}
            <p className="mt-4 text-xs text-muted">
              {entry.clientCreatedAt && Math.abs(entry.clientCreatedAt.getTime() - entry.receivedAt.getTime()) > 5 * 60_000
                ? `Enviada no totem em ${formatDateTime(entry.clientCreatedAt, timeZone)} (chegou depois, sem internet no momento). `
                : ""}
              {entry.consentAt ? `Aceitou os termos em ${formatDateTime(entry.consentAt, timeZone)}.` : ""}
            </p>
          </section>

          <section className="rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60">
            <p className="mb-3 font-bold text-brand-800">Histórico</p>
            {entry.history.length === 0 ? (
              <p className="text-sm text-muted">Ninguém da equipe mexeu nesta mensagem ainda.</p>
            ) : (
              <ol className="space-y-3">
                {entry.history.map((event, index) => (
                  <li key={index} className="border-l-2 border-brand-100 pl-3">
                    <p className={`text-sm ${event.type === "note" ? "whitespace-pre-wrap text-ink" : "font-semibold text-brand-800"}`}>
                      {describeEvent(event)}
                    </p>
                    <p className="text-xs text-muted">
                      {event.userName ?? "Equipe"} · {formatDateTime(event.createdAt, timeZone)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <EntryActions slug={access.tenant.slug} id={entry.id} status={entry.status} enrollmentStatus={entry.enrollmentStatus} />
      </div>
    </>
  );
}
