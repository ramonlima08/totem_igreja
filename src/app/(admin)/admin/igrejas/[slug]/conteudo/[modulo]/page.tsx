import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { buttonClasses } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/panel-shell";

import { ItemList } from "./item-list";

export const metadata: Metadata = { title: "Conteúdo do totem — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/conteudo/[modulo]">;

export default function ItemsPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Items params={params} />
    </Suspense>
  );
}

async function Items({ params }: Pick<Props, "params">) {
  const { slug, modulo } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.listItems(access, modulo);
  if (!board) notFound();

  const base = `/admin/igrejas/${access.tenant.slug}/conteudo/${board.module.slug}`;
  return (
    <>
      <PageHeader
        title={board.module.title}
        description="O que está publicado aparece no totem até a data de término. Rascunhos e arquivados ficam só aqui."
      />
      {board.canEdit ? (
        <Link href={`${base}/novo`} className={`${buttonClasses("primary")} mb-6`}>
          + Novo item
        </Link>
      ) : (
        <p className="mb-6 rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver estes itens, mas não tem permissão para alterá-los. Fale com o responsável pela igreja.
        </p>
      )}
      <ItemList
        slug={access.tenant.slug}
        moduleSlug={board.module.slug}
        items={board.items}
        canEdit={board.canEdit}
        timeZone={access.tenant.timezone}
        now={new Date().toISOString()}
      />
    </>
  );
}
