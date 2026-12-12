import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireSuperAdmin } from "@/lib/session";
import { tenancy } from "@/modules/tenancy";
import { buttonClasses } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/panel-shell";

export const metadata: Metadata = { title: "Igrejas — Totem Igreja" };

const STATUS_LABEL = { active: "Ativa", suspended: "Suspensa", cancelled: "Cancelada" } as const;

export default function TenantsPage({ searchParams }: PageProps<"/platform/igrejas">) {
  return (
    <>
      <PageHeader
        title="Igrejas"
        description="Igrejas que usam o totem na plataforma."
        action={
          <Link href="/platform/igrejas/nova" className={buttonClasses()}>
            + Nova igreja
          </Link>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <CreatedNotice searchParams={searchParams} />
        <TenantTable />
      </Suspense>
    </>
  );
}

async function CreatedNotice({ searchParams }: Pick<PageProps<"/platform/igrejas">, "searchParams">) {
  const { criada } = await searchParams;
  if (typeof criada !== "string") return null;
  return (
    <p role="status" className="mb-6 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
      Igreja cadastrada com o menu padrão do totem.
    </p>
  );
}

async function TenantTable() {
  const user = await requireSuperAdmin();
  const result = await tenancy.listTenants({ userId: user.id, isSuperAdmin: user.isSuperAdmin });
  if (!result.ok) return <p className="text-red-600">{result.error.message}</p>;

  if (result.value.length === 0) {
    return <p className="rounded-card bg-white p-10 text-center text-muted">Nenhuma igreja cadastrada ainda.</p>;
  }

  return (
    <div className="overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-brand-100/60">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface/60 text-xs font-semibold uppercase tracking-wider text-muted">
          <tr>
            <th className="px-5 py-3">Igreja</th>
            <th className="hidden px-5 py-3 sm:table-cell">Plano</th>
            <th className="hidden px-5 py-3 md:table-cell">Módulos</th>
            <th className="px-5 py-3">Situação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface">
          {result.value.map((tenant) => (
            <tr key={tenant.id}>
              <td className="px-5 py-4">
                <p className="font-semibold text-ink">{tenant.name}</p>
                <p className="text-xs text-muted">/{tenant.slug}</p>
              </td>
              <td className="hidden px-5 py-4 sm:table-cell">{tenant.planName}</td>
              <td className="hidden px-5 py-4 md:table-cell">{tenant.moduleCount}</td>
              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                    tenant.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-accent-50 text-accent-800"
                  }`}
                >
                  {STATUS_LABEL[tenant.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableSkeleton() {
  return <div className="h-48 animate-pulse rounded-card bg-white" />;
}
