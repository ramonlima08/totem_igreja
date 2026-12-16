import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { requireSuperAdmin } from "@/lib/session";
import { users } from "@/modules/users";
import { PageHeader } from "@/shared/ui/panel-shell";

import { formatDate } from "../labels";
import { AccessPanel } from "./access-panel";
import { DangerZone } from "./danger-zone";
import { MembershipsPanel } from "./memberships-panel";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Usuário — Acolhe" };

type Props = PageProps<"/platform/usuarios/[userId]">;

export default function UserPage({ params }: Props) {
  return (
    <>
      <Link href="/platform/usuarios" className="mb-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
        ← Usuários
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <UserDetail params={params} />
      </Suspense>
    </>
  );
}

async function UserDetail({ params }: Pick<Props, "params">) {
  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();
  const current = await requireSuperAdmin();
  const detail = await users.getUser({ userId: current.id, isSuperAdmin: current.isSuperAdmin }, userId);
  if (!detail) notFound();
  const { user, tenants, isSelf } = detail;

  return (
    <>
      <PageHeader title={user.name} description={`${user.email} · criado em ${formatDate(user.createdAt)}`} />
      <div className="space-y-6">
        <ProfileForm userId={user.id} name={user.name} email={user.email} />
        <AccessPanel
          userId={user.id}
          email={user.email}
          isSelf={isSelf}
          isSuperAdmin={user.isSuperAdmin}
          disabled={user.disabledAt !== null}
        />
        <MembershipsPanel userId={user.id} memberships={user.memberships} tenants={tenants} />
        {isSelf ? null : <DangerZone userId={user.id} name={user.name} />}
      </div>
    </>
  );
}
