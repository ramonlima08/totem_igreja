import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireUser } from "@/lib/session";
import { tenancy } from "@/modules/tenancy";
import { PageHeader } from "@/shared/ui/panel-shell";

export const metadata: Metadata = { title: "Painel — Totem Igreja" };

const ROLE_LABEL = { owner: "Responsável", admin: "Administrador", editor: "Editor" } as const;

export default function AdminHome() {
  return (
    <>
      <PageHeader title="Suas igrejas" description="Escolha a igreja que deseja gerenciar." />
      <Suspense fallback={<div className="h-32 animate-pulse rounded-card bg-white" />}>
        <MyChurches />
      </Suspense>
    </>
  );
}

async function MyChurches() {
  const user = await requireUser();
  const churches = await tenancy.listMyTenants({ userId: user.id, isSuperAdmin: user.isSuperAdmin });

  if (churches.length === 0) {
    return (
      <p className="rounded-card bg-white p-10 text-center text-muted">
        Você ainda não faz parte da equipe de nenhuma igreja.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {churches.map((church) => (
        <li key={church.id}>
          <Link
            href={`/admin/igrejas/${church.slug}`}
            className="block rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60 transition hover:-translate-y-0.5 hover:ring-brand-300"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-600">{ROLE_LABEL[church.role]}</p>
            <p className="mt-2 text-xl font-bold text-brand-800">{church.name}</p>
            <p className="text-sm text-muted">/{church.slug}</p>
            <p className="mt-4 text-sm font-semibold text-brand-600">Abrir painel →</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
