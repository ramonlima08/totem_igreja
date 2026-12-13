import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { requireChurchAccess } from "@/lib/church-access";
import { team } from "@/modules/team";
import { canManageMemberRole } from "@/shared/kernel/church-access";

import { PermissionsForm } from "./permissions-form";

export const metadata: Metadata = { title: "Permissões — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/equipe/[userId]">;

export default function MemberPermissionsPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <Permissions params={params} />
    </Suspense>
  );
}

async function Permissions({ params }: Pick<Props, "params">) {
  const { slug, userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();
  const access = await requireChurchAccess(slug);
  const board = await team.getMemberPermissions(access, userId);
  if (!board) notFound();
  const back = `/admin/igrejas/${access.tenant.slug}/equipe`;
  const { member } = board;

  return (
    <>
      <Link href={back} className="mb-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
        ← Voltar para a equipe
      </Link>
      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-brand-800">Permissões de {member.name}</h1>
        <p className="mt-1 text-muted">{member.email}</p>
      </header>
      {member.role !== "editor" ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">
          Administradores e o responsável já podem tudo no painel; permissões por módulo valem só para editores.
        </p>
      ) : (
        <PermissionsForm
          slug={access.tenant.slug}
          userId={member.userId}
          modules={board.modules}
          initial={member.permissions}
          canEdit={member.userId !== access.userId && canManageMemberRole(access, member.role)}
        />
      )}
    </>
  );
}
