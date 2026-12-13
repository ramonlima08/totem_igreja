import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { ScheduleManager } from "./schedule-manager";

export const metadata: Metadata = { title: "Cultos e horários — Totem Igreja" };

export default function SchedulesPage({ params }: PageProps<"/admin/igrejas/[slug]/cultos">) {
  return (
    <>
      <PageHeader title="Cultos e horários" description="Os cultos da semana aparecem no totem, na tela inicial e no descanso (próximo culto)." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <Schedules params={params} />
      </Suspense>
    </>
  );
}

async function Schedules({ params }: Pick<PageProps<"/admin/igrejas/[slug]/cultos">, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.listSchedules(access);

  if (!board) {
    return (
      <p className="rounded-card bg-white p-10 text-center text-muted">
        Esta igreja não tem um módulo de cultos no menu do totem.
      </p>
    );
  }
  return <ScheduleManager slug={access.tenant.slug} board={board} />;
}
