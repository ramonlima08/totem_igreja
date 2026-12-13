"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import type { Member, TeamModule } from "@/modules/team/domain/team";
import { CHURCH_ROLE_LABEL } from "@/shared/kernel/church-access";
import { Button, buttonClasses } from "@/shared/ui/button";

import { changeRoleAction, removeMemberAction, type TeamActionResult } from "./actions";

type Row = Member & { manageable: boolean };
type Props = { slug: string; currentUserId: string; members: Row[]; modules: TeamModule[]; canAssignAdmin: boolean };

const ROLE_TONE = {
  owner: "bg-accent-100 text-accent-900",
  admin: "bg-brand-50 text-brand-700",
  editor: "bg-surface text-ink/80",
} as const;

export function MemberList({ slug, currentUserId, members, modules, canAssignAdmin }: Props) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold text-brand-800">
        Pessoas na equipe <span className="text-sm font-semibold text-muted">({members.length})</span>
      </h2>
      <ul className="grid gap-3 xl:grid-cols-2">
        {members.map((member) => (
          <MemberCard
            key={member.userId}
            slug={slug}
            member={member}
            isSelf={member.userId === currentUserId}
            modules={modules}
            canAssignAdmin={canAssignAdmin}
          />
        ))}
      </ul>
    </section>
  );
}

function summary(member: Member, modules: TeamModule[]) {
  const title = (id: string) => modules.find((module) => module.id === id)?.title;
  const edits = member.permissions.filter((p) => p.canEditContent).map((p) => title(p.moduleId)).filter(Boolean);
  const inbox = member.permissions.filter((p) => p.canViewInbox).map((p) => title(p.moduleId)).filter(Boolean);
  return { edits, inbox };
}

function MemberCard({
  slug,
  member,
  isSelf,
  modules,
  canAssignAdmin,
}: {
  slug: string;
  member: Row;
  isSelf: boolean;
  modules: TeamModule[];
  canAssignAdmin: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { edits, inbox } = summary(member, modules);

  function run(action: () => Promise<TeamActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <li className={`rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60 ${pending ? "animate-pulse" : ""}`}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-brand-900">
            {member.name} {isSelf ? <span className="text-sm font-semibold text-muted">(você)</span> : null}
          </p>
          <p className="truncate text-sm text-muted">{member.email}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_TONE[member.role]}`}>{CHURCH_ROLE_LABEL[member.role]}</span>
      </div>

      {member.role === "editor" ? (
        <div className="mt-3 space-y-1 text-sm">
          <p>
            <span className="font-semibold text-brand-800">Edita:</span>{" "}
            <span className="text-ink/80">{edits.length ? edits.join(", ") : "nenhum módulo"}</span>
          </p>
          <p>
            <span className="font-semibold text-brand-800">Caixa de entrada:</span>{" "}
            <span className="text-ink/80">{inbox.length ? inbox.join(", ") : "nenhuma"}</span>
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">Acesso a todo o painel.</p>
      )}

      {member.manageable ? (
        confirming ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="flex-1 font-semibold text-red-800">Tirar {member.name} da equipe? A conta continua existindo.</span>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => removeMemberAction(slug, member.userId))}
              className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
            >
              Remover
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-100/60 pt-3">
            {member.role === "editor" ? (
              <Link href={`/admin/igrejas/${slug}/equipe/${member.userId}`} className={buttonClasses("secondary")}>
                Permissões
              </Link>
            ) : null}
            {canAssignAdmin ? (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => changeRoleAction(slug, member.userId, member.role === "editor" ? "admin" : "editor"))}
              >
                {member.role === "editor" ? "Tornar administrador" : "Tornar editor"}
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
              Remover
            </Button>
          </div>
        )
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}
