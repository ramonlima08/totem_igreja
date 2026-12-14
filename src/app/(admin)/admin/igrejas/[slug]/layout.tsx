import { Suspense } from "react";

import { UserMenu, UserMenuSkeleton } from "@/app/_components/user-menu";
import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { inbox } from "@/modules/inbox";
import { canManageTeam, CHURCH_ROLE_LABEL } from "@/shared/kernel/church-access";
import { NavLinks, type NavItem } from "@/shared/ui/nav-links";
import { PanelShell } from "@/shared/ui/panel-shell";

export default function ChurchLayout({ children, params }: LayoutProps<"/admin/igrejas/[slug]">) {
  return (
    <PanelShell
      area="Painel da igreja"
      nav={
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/10" />}>
          <ChurchNav params={params} />
        </Suspense>
      }
      user={
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu area="admin" />
        </Suspense>
      }
    >
      {children}
    </PanelShell>
  );
}

async function ChurchNav({ params }: Pick<LayoutProps<"/admin/igrejas/[slug]">, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const base = `/admin/igrejas/${access.tenant.slug}`;
  const [itemModules, pageModules, qrModules, groupsTitle, leadersTitle, newMessages] = await Promise.all([
    content.listItemModules(access),
    content.listPageModules(access),
    content.listQrModules(access),
    content.lifeGroupsTitle(access),
    content.leadersTitle(access),
    inbox.countNewInbox(access),
  ]);
  const items: NavItem[] = [
    { href: base, label: "Visão geral" },
    { href: `${base}/caixa-de-entrada`, label: newMessages > 0 ? `Caixa de entrada (${newMessages})` : "Caixa de entrada" },
    ...(canManageTeam(access) ? [{ href: `${base}/equipe`, label: "Equipe" }] : []),
    { heading: "Totem" },
    { href: `${base}/menu`, label: "Menu do totem" },
    { href: `${base}/descanso`, label: "Tela de descanso" },
    ...pageModules.map((module) => ({ href: `${base}/paginas/${module.slug}`, label: module.title })),
    ...(leadersTitle ? [{ href: `${base}/lideranca`, label: leadersTitle }] : []),
    { href: `${base}/cultos`, label: "Cultos e horários" },
    ...itemModules.map((module) => ({ href: `${base}/conteudo/${module.slug}`, label: module.title })),
    ...(groupsTitle ? [{ href: `${base}/grupos`, label: groupsTitle }] : []),
    ...qrModules.map((module) => ({ href: `${base}/qrcodes/${module.slug}`, label: module.title })),
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/10 px-4 py-3">
        <p className="truncate font-bold">{access.tenant.name}</p>
        <p className="text-xs text-brand-100">{CHURCH_ROLE_LABEL[access.role]}</p>
      </div>
      <NavLinks items={items} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 text-xs font-semibold lg:flex-col">
        <a href={`/totem/${access.tenant.slug}`} target="_blank" rel="noreferrer" className="text-accent-300 hover:underline">
          Abrir o totem ↗
        </a>
        <a href="/admin" className="text-brand-100 hover:text-white">
          ← Suas igrejas
        </a>
      </div>
    </div>
  );
}
