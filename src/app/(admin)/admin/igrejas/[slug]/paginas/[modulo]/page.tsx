import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { PageEditor } from "./page-editor";

export const metadata: Metadata = { title: "Página do totem — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/paginas/[modulo]">;

export default function ContentPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Page params={params} />
    </Suspense>
  );
}

async function Page({ params }: Pick<Props, "params">) {
  const { slug, modulo } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.getPage(access, modulo);
  if (!board) notFound();
  return (
    <>
      <PageHeader title={board.module.title} description="Monte a página com blocos de texto, versículo, valores e contatos. A ordem aqui é a ordem no totem." />
      <PageEditor
        slug={access.tenant.slug}
        moduleSlug={board.module.slug}
        initial={board.sections}
        canEdit={board.canEdit}
      />
    </>
  );
}
