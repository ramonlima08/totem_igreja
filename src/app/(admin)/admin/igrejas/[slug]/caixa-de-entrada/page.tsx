import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { inbox } from "@/modules/inbox";
import { inboxFilterQuery, KIND_LABEL, parseInboxFilter, STATUS_FILTERS } from "@/modules/inbox/domain/inbox";
import { buttonClasses } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/panel-shell";

import { formatDateTime } from "./format";
import { EnrollmentBadge, StatusBadge } from "./status-badge";

export const metadata: Metadata = { title: "Caixa de entrada — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/caixa-de-entrada">;

export default function InboxPage({ params, searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Caixa de entrada"
        description="Visitantes, pedidos de oração e inscrições que chegaram pelo totem."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <Inbox params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const access = await requireChurchAccess(slug);
  const filter = parseInboxFilter(query);
  const pageParam = Array.isArray(query.pagina) ? query.pagina[0] : query.pagina;
  const { sources, entries, total, page, pages } = await inbox.listInbox(access, filter, Number(pageParam ?? 1));
  const base = `/admin/igrejas/${access.tenant.slug}/caixa-de-entrada`;
  const selectedSource = sources.find((source) => source.id === filter.moduleId);
  const timeZone = access.tenant.timezone;

  if (sources.length === 0) {
    return (
      <p className="rounded-card bg-white p-10 text-center text-muted">
        Você ainda não tem acesso a nenhuma caixa de entrada. Fale com o responsável pela igreja.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap gap-2" aria-label="Situação">
        {STATUS_FILTERS.map((option) => {
          const active = option.value === filter.status;
          return (
            <Link
              key={option.value}
              href={`${base}${inboxFilterQuery({ ...filter, status: option.value })}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                active ? "bg-brand-500 text-white ring-brand-500" : "bg-white text-brand-800 ring-brand-100 hover:bg-brand-50"
              }`}
            >
              {option.label}
            </Link>
          );
        })}
      </nav>

      <form action={base} className="grid gap-3 rounded-card bg-white p-4 shadow-sm ring-1 ring-brand-100/60 md:grid-cols-[1fr_1fr_1.2fr_auto]">
        {filter.status !== "open" ? <input type="hidden" name="situacao" value={filter.status} /> : null}
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Onde chegou
          <select name="modulo" defaultValue={filter.moduleId ?? ""} className="block w-full rounded-xl border-0 bg-white px-3 py-2.5 ring-1 ring-brand-100">
            <option value="">Todos os módulos</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.title}
                {source.newCount > 0 ? ` (${source.newCount} nova${source.newCount === 1 ? "" : "s"})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Evento / item
          <select
            name="item"
            defaultValue={filter.itemId ?? ""}
            disabled={!selectedSource || selectedSource.items.length === 0}
            className="block w-full rounded-xl border-0 bg-white px-3 py-2.5 ring-1 ring-brand-100 disabled:bg-surface"
          >
            <option value="">{selectedSource?.items.length ? "Todos" : "Escolha um módulo com itens"}</option>
            {selectedSource?.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Buscar
          <input
            name="busca"
            defaultValue={filter.search ?? ""}
            placeholder="Nome ou telefone"
            className="block w-full rounded-xl border-0 bg-white px-3 py-2.5 ring-1 ring-brand-100"
          />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className={buttonClasses("primary")}>
            Filtrar
          </button>
          {filter.moduleId || filter.itemId || filter.search ? (
            <Link href={`${base}${inboxFilterQuery({ status: filter.status, moduleId: null, itemId: null, search: null })}`} className={buttonClasses("ghost")}>
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {total} mensage{total === 1 ? "m" : "ns"}
          {pages > 1 ? ` · página ${page} de ${pages}` : ""}
        </p>
        {total > 0 ? (
          <a href={`${base}/exportar${inboxFilterQuery(filter)}`} className={buttonClasses("secondary")}>
            Exportar planilha (CSV)
          </a>
        ) : null}
      </div>

      {entries.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">Nenhuma mensagem com esses filtros.</p>
      ) : (
        <ul className="divide-y divide-brand-100/60 overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-brand-100/60">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link
                href={`${base}/${entry.id}${inboxFilterQuery(filter, page > 1 ? { pagina: String(page) } : {})}`}
                className={`flex flex-col gap-1 px-5 py-4 transition hover:bg-brand-50/60 ${entry.status === "new" ? "bg-accent-50/40" : ""}`}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`min-w-0 flex-1 truncate text-base text-brand-900 ${entry.status === "new" ? "font-extrabold" : "font-semibold"}`}>
                    {entry.name}
                  </span>
                  <StatusBadge status={entry.status} />
                  {entry.enrollmentStatus && entry.enrollmentStatus !== "confirmed" ? <EnrollmentBadge status={entry.enrollmentStatus} /> : null}
                </span>
                <span className="text-sm text-muted">
                  <span className="font-semibold text-brand-700">{KIND_LABEL[entry.kind]}</span> · {entry.target ?? entry.moduleTitle}
                  {entry.phone ? ` · ${entry.phone}` : ""}
                </span>
                {entry.preview ? <span className="line-clamp-1 text-sm text-ink/80">“{entry.preview}”</span> : null}
                <span className="text-xs text-muted">{formatDateTime(entry.receivedAt, timeZone)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav className="flex justify-center gap-2" aria-label="Páginas">
          {page > 1 ? (
            <Link href={`${base}${inboxFilterQuery(filter, { pagina: String(page - 1) })}`} className={buttonClasses("secondary")}>
              ← Anteriores
            </Link>
          ) : null}
          {page < pages ? (
            <Link href={`${base}${inboxFilterQuery(filter, { pagina: String(page + 1) })}`} className={buttonClasses("secondary")}>
              Mais antigas →
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
