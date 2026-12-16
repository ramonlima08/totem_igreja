import type { Metadata } from "next";
import { Suspense } from "react";

import { requireSuperAdmin } from "@/lib/session";
import { users } from "@/modules/users";
import { PageHeader } from "@/shared/ui/panel-shell";

import { NewUserForm } from "./new-user-form";

export const metadata: Metadata = { title: "Novo usuário — Acolhe" };

export default function NewUserPage() {
  return (
    <>
      <PageHeader title="Novo usuário" description="Cria a conta de acesso e, se quiser, já coloca a pessoa numa igreja." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <FormWithTenants />
      </Suspense>
    </>
  );
}

async function FormWithTenants() {
  const user = await requireSuperAdmin();
  const tenants = await users.listTenantOptions({ userId: user.id, isSuperAdmin: user.isSuperAdmin });
  return <NewUserForm tenants={tenants} />;
}
