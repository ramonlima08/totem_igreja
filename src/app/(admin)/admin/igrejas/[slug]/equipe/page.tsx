import type { Metadata } from "next";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { team } from "@/modules/team";
import { canManageMemberRole } from "@/shared/kernel/church-access";
import { PageHeader } from "@/shared/ui/panel-shell";

import { AddMemberForm } from "./add-member-form";
import { MemberList } from "./member-list";

export const metadata: Metadata = { title: "Equipe — Totem Igreja" };

type Props = PageProps<"/admin/igrejas/[slug]/equipe">;

export default function TeamPage({ params }: Props) {
  return (
    <>
      <PageHeader title="Equipe" description="Quem acessa o painel desta igreja e o que cada pessoa pode fazer." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
        <Team params={params} />
      </Suspense>
    </>
  );
}

async function Team({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const board = await team.listTeam(access);
  if (!board) {
    return (
      <p className="rounded-card bg-white p-10 text-center text-muted">
        Só o responsável e os administradores da igreja gerenciam a equipe.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <AddMemberForm slug={access.tenant.slug} canAddAdmin={canManageMemberRole(access, "admin")} />
      <MemberList
        slug={access.tenant.slug}
        currentUserId={access.userId}
        members={board.members.map((member) => ({
          ...member,
          manageable: member.userId !== access.userId && canManageMemberRole(access, member.role),
        }))}
        modules={board.modules}
        canAssignAdmin={canManageMemberRole(access, "admin")}
      />
    </div>
  );
}
