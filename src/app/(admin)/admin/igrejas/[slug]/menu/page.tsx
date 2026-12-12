import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { canManageMenu } from "@/shared/kernel/church-access";
import { PageHeader } from "@/shared/ui/panel-shell";

import { MenuList } from "./menu-list";

export const metadata: Metadata = { title: "Menu do totem — Totem Igreja" };

export default function MenuPage({ params }: PageProps<"/admin/igrejas/[slug]/menu">) {
  return (
    <>
      <PageHeader
        title="Menu do totem"
        description="Escolha quais módulos aparecem na tela inicial do totem, em que ordem e com que nome."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <Menu params={params} />
      </Suspense>
    </>
  );
}

async function Menu({ params }: Pick<PageProps<"/admin/igrejas/[slug]/menu">, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const modules = await content.listMenu(access);
  return <MenuList slug={access.tenant.slug} modules={modules} canEdit={canManageMenu(access)} />;
}
