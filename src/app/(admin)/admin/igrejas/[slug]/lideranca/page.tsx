import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { LeaderManager } from "./leader-manager";

export const metadata: Metadata = { title: "Liderança — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/lideranca">;

export default function LeadersPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Leaders params={params} />
    </Suspense>
  );
}

async function Leaders({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.listLeaders(access);
  if (!board) {
    return (
      <>
        <PageHeader title="Liderança" />
        <p className="rounded-card bg-white p-10 text-center text-muted">Esta igreja não tem um módulo de liderança no menu do totem.</p>
      </>
    );
  }
  return (
    <>
      <PageHeader title={board.module.title} description="Pastores e líderes, na ordem em que aparecem no totem." />
      <LeaderManager slug={access.tenant.slug} board={board} />
    </>
  );
}
