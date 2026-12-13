import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { inbox } from "@/modules/inbox";
import { canManageMenu } from "@/shared/kernel/church-access";
import { buttonClasses } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/panel-shell";

export const metadata: Metadata = { title: "Painel da igreja — Totem Igreja" };

export default function ChurchOverviewPage({ params }: PageProps<"/admin/igrejas/[slug]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-white" />}>
      <Overview params={params} />
    </Suspense>
  );
}

const NEXT_STEPS = [
  "Grupos de vida",
  "Liderança, páginas e contatos",
  "Pix e redes sociais",
];

async function Overview({ params }: Pick<PageProps<"/admin/igrejas/[slug]">, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const [modules, newMessages] = await Promise.all([content.listMenu(access), inbox.countNewInbox(access)]);
  const visible = modules.filter((module) => module.enabled).length;
  const base = `/admin/igrejas/${access.tenant.slug}`;

  return (
    <>
      <PageHeader title={access.tenant.name} description="Gerencie o que aparece no totem da sua igreja." />

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">Caixa de entrada</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-800">
            {newMessages}{" "}
            <span className="text-lg font-semibold text-muted">
              {newMessages === 1 ? "mensagem nova" : "mensagens novas"}
            </span>
          </p>
          <p className="mt-2 text-sm text-muted">Visitantes, pedidos de oração e inscrições que chegaram pelo totem.</p>
          <Link href={`${base}/caixa-de-entrada`} className={`${buttonClasses("primary")} mt-5`}>
            Abrir a caixa de entrada
          </Link>
        </section>
        <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">Menu do totem</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-800">
            {visible} <span className="text-lg font-semibold text-muted">de {modules.length} módulos visíveis</span>
          </p>
          <p className="mt-2 text-sm text-muted">Escolha o que aparece, a ordem e o nome de cada módulo.</p>
          <Link href={`${base}/menu`} className={`${buttonClasses("primary")} mt-5`}>
            {canManageMenu(access) ? "Organizar o menu" : "Ver o menu"}
          </Link>
        </section>

        <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">Totem</p>
          <p className="mt-2 text-xl font-bold text-brand-800">/totem/{access.tenant.slug}</p>
          <p className="mt-2 text-sm text-muted">
            Endereço para abrir no tablet (Fully Kiosk). As mudanças feitas aqui aparecem ao recarregar o totem.
          </p>
          <a href={`/totem/${access.tenant.slug}`} target="_blank" rel="noreferrer" className={`${buttonClasses("secondary")} mt-5`}>
            Abrir o totem ↗
          </a>
        </section>
      </div>

      <section className="mt-8 rounded-card border border-dashed border-brand-200 p-6">
        <p className="font-bold text-brand-800">Em construção</p>
        <p className="mt-1 text-sm text-muted">Próximas telas para editar o conteúdo do totem:</p>
        <ul className="mt-3 grid gap-2 text-sm text-ink/80 sm:grid-cols-2">
          {NEXT_STEPS.map((step) => (
            <li key={step} className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent-500" aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
