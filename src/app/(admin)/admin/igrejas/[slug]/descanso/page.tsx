import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { StandbyManager } from "./standby-manager";

export const metadata: Metadata = { title: "Tela de descanso — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/descanso">;

export default function StandbyPage({ params }: Props) {
  return (
    <>
      <PageHeader
        title="Tela de descanso"
        description="O que o totem mostra quando ninguém está usando: boas-vindas, próximo culto, eventos em destaque e as artes da igreja."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <Standby params={params} />
      </Suspense>
    </>
  );
}

async function Standby({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.getStandbyBoard(access);
  return <StandbyManager slug={access.tenant.slug} board={board} />;
}
