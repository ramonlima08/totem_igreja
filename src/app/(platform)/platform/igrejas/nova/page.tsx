import type { Metadata } from "next";
import { Suspense } from "react";

import { requireSuperAdmin } from "@/lib/session";
import { MIN_PASSWORD_LENGTH, tenancy } from "@/modules/tenancy";
import { PageHeader } from "@/shared/ui/panel-shell";

import { NewTenantForm } from "./new-tenant-form";

export const metadata: Metadata = { title: "Nova igreja — Totem Igreja" };

export default function NewTenantPage() {
  return (
    <>
      <PageHeader
        title="Nova igreja"
        description="A igreja já começa com os 14 módulos do totem, que podem ser ajustados depois."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <FormWithPlans />
      </Suspense>
    </>
  );
}

async function FormWithPlans() {
  await requireSuperAdmin();
  const plans = await tenancy.listPlans();
  const options = plans.map((plan) => ({
    value: plan.id,
    label: `${plan.name} — até ${plan.maxDevices} totem${plan.maxDevices > 1 ? "s" : ""}`,
  }));
  return <NewTenantForm plans={options} minPasswordLength={MIN_PASSWORD_LENGTH} />;
}
