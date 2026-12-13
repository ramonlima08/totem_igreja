import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemEditorPage } from "../item-editor-page";

export const metadata: Metadata = { title: "Novo item — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/conteudo/[modulo]/novo">;

export default function NewItemPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <NewItem params={params} />
    </Suspense>
  );
}

async function NewItem({ params }: Pick<Props, "params">) {
  const { slug, modulo } = await params;
  return <ItemEditorPage slug={slug} moduleSlug={modulo} id={null} />;
}
