import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { ItemEditorPage } from "../item-editor-page";

export const metadata: Metadata = { title: "Editar item — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/conteudo/[modulo]/[id]">;

export default function EditItemPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <EditItem params={params} />
    </Suspense>
  );
}

async function EditItem({ params }: Pick<Props, "params">) {
  const { slug, modulo, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <ItemEditorPage slug={slug} moduleSlug={modulo} id={id} />;
}
