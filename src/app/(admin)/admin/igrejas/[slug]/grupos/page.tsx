import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { GroupManager } from "./group-manager";

export const metadata: Metadata = { title: "Grupos de vida — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/grupos">;

export default function GroupsPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Groups params={params} />
    </Suspense>
  );
}

async function Groups({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.listLifeGroups(access);
  if (!board) {
    return (
      <>
        <PageHeader title="Grupos de vida" />
        <p className="rounded-card bg-white p-10 text-center text-muted">Esta igreja não tem um módulo de grupos no menu do totem.</p>
      </>
    );
  }
  return (
    <>
      <PageHeader
        title={board.module.title}
        description="Os grupos ativos aparecem no totem, com filtro por bairro e por público. Quem toca em “Quero participar” cai na caixa de entrada."
      />
      <GroupManager slug={access.tenant.slug} board={board} />
    </>
  );
}
