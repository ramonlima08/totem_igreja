"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import type { MemberRole, Membership, TenantOption } from "@/modules/users/domain/user";
import { Button } from "@/shared/ui/button";

import { addMembershipAction, changeMembershipRoleAction, removeMembershipAction, type UserActionResult } from "../actions";
import { ROLE_OPTIONS } from "../labels";
import { Card, ErrorText } from "./card";

const CONTROL =
  "block rounded-xl border-0 bg-white px-3 py-2.5 text-sm text-ink ring-1 ring-inset ring-brand-100 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:opacity-60";

type Props = { userId: string; memberships: Membership[]; tenants: TenantOption[] };

export function MembershipsPanel({ userId, memberships, tenants }: Props) {
  const available = tenants.filter((tenant) => !memberships.some((m) => m.tenantId === tenant.id));

  return (
    <Card title="Igrejas" description="Equipes de que a pessoa participa e o papel em cada uma.">
      {memberships.length === 0 ? (
        <p className="rounded-xl bg-surface/60 p-4 text-sm text-muted">Ainda não participa de nenhuma igreja.</p>
      ) : (
        <ul className="divide-y divide-surface rounded-xl ring-1 ring-brand-100/60">
          {memberships.map((membership) => (
            <MembershipRow key={membership.tenantId} userId={userId} membership={membership} />
          ))}
        </ul>
      )}
      <AddMembership userId={userId} tenants={available} />
    </Card>
  );
}

function MembershipRow({ userId, membership }: { userId: string; membership: Membership }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function run(action: () => Promise<UserActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
      setConfirming(false);
    });
  }

  return (
    <li className={`p-4 ${pending ? "animate-pulse" : ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <Link href={`/admin/igrejas/${membership.tenantSlug}`} className="font-semibold text-brand-900 hover:underline">
            {membership.tenantName}
          </Link>
          <p className="text-xs text-muted">/{membership.tenantSlug}</p>
        </div>
        <label className="sr-only" htmlFor={`role-${membership.tenantId}`}>
          Papel em {membership.tenantName}
        </label>
        <select
          id={`role-${membership.tenantId}`}
          className={`${CONTROL} w-full sm:w-44`}
          value={membership.role}
          disabled={pending}
          onChange={(e) => run(() => changeMembershipRoleAction(userId, membership.tenantId, e.target.value))}
        >
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {confirming ? null : (
          <Button variant="ghost" className="text-red-600 hover:text-red-700" disabled={pending} onClick={() => setConfirming(true)}>
            Remover
          </Button>
        )}
      </div>
      {confirming ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
          <span className="flex-1 font-semibold text-red-800">Tirar da equipe de {membership.tenantName}? A conta continua existindo.</span>
          <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
            Cancelar
          </Button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => removeMembershipAction(userId, membership.tenantId))}
            className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
          >
            Remover
          </button>
        </div>
      ) : null}
      <ErrorText message={error} />
    </li>
  );
}

function AddMembership({ userId, tenants }: { userId: string; tenants: TenantOption[] }) {
  const [tenantId, setTenantId] = useState("");
  const [role, setRole] = useState<MemberRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (tenants.length === 0) return null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addMembershipAction(userId, tenantId, role);
      if (!result.ok) setError(result.message);
      else setTenantId("");
    });
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-3 border-t border-brand-100/60 pt-5 sm:grid-cols-[1fr_auto_auto]">
      <label className="space-y-1 text-sm font-semibold text-brand-900">
        Adicionar a uma igreja
        <select className={`${CONTROL} w-full`} value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
          <option value="">Escolha a igreja</option>
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-sm font-semibold text-brand-900">
        Papel
        <select className={`${CONTROL} w-full`} value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={pending || !tenantId} className="sm:self-end">
        {pending ? "Adicionando…" : "Adicionar"}
      </Button>
      <div className="sm:col-span-3">
        <ErrorText message={error} />
      </div>
    </form>
  );
}
