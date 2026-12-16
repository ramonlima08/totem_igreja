import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { requireSuperAdmin } from "@/lib/session";
import { users } from "@/modules/users";
import { CHURCH_ROLE_LABEL } from "@/shared/kernel/church-access";
import { buttonClasses } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/panel-shell";

import { formatDate, ROLE_TONE } from "./labels";

export const metadata: Metadata = { title: "Usuários — Acolhe" };

type Props = PageProps<"/platform/usuarios">;

export default function UsersPage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Usuários"
        description="Todas as contas da plataforma e as igrejas de que cada pessoa participa."
        action={
          <Link href="/platform/usuarios/novo" className={buttonClasses()}>
            + Novo usuário
          </Link>
        }
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-white" />}>
        <UserList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UserList({ searchParams }: Pick<Props, "searchParams">) {
  const { busca, removido } = await searchParams;
  const search = typeof busca === "string" ? busca : "";
  const user = await requireSuperAdmin();
  const result = await users.listUsers({ userId: user.id, isSuperAdmin: user.isSuperAdmin }, search);
  if (!result.ok) return <p className="text-red-600">{result.error.message}</p>;

  return (
    <div className="space-y-4">
      {removido ? (
        <p role="status" className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
          Usuário removido.
        </p>
      ) : null}

      <Form action="/platform/usuarios" className="flex flex-wrap gap-2">
        <label htmlFor="busca" className="sr-only">
          Buscar por nome ou e-mail
        </label>
        <input
          id="busca"
          name="busca"
          type="search"
          defaultValue={search}
          placeholder="Buscar por nome ou e-mail"
          className="block min-w-0 flex-1 rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset ring-brand-100 placeholder:text-muted/70 focus:ring-2 focus:ring-brand-500 focus:outline-none"
        />
        <button type="submit" className={buttonClasses("secondary")}>
          Buscar
        </button>
        {search ? (
          <Link href="/platform/usuarios" className={buttonClasses("ghost")}>
            Limpar
          </Link>
        ) : null}
      </Form>

      {result.value.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">
          {search ? "Nenhum usuário encontrado com essa busca." : "Nenhum usuário cadastrado ainda."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-brand-100/60">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface/60 text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3">Usuário</th>
                <th className="hidden px-5 py-3 md:table-cell">Igrejas</th>
                <th className="hidden px-5 py-3 sm:table-cell">Criado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface">
              {result.value.map((item) => (
                <tr key={item.id} className="hover:bg-surface/40">
                  <td className="px-5 py-4 align-top">
                    <Link href={`/platform/usuarios/${item.id}`} className="font-semibold text-ink hover:text-brand-600 hover:underline">
                      {item.name}
                    </Link>
                    {item.id === user.id ? <span className="ml-1 text-xs font-semibold text-muted">(você)</span> : null}
                    <p className="break-all text-xs text-muted">{item.email}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {item.isSuperAdmin ? (
                        <span className="rounded-full bg-brand-700 px-2 py-0.5 text-xs font-bold text-white">Super admin</span>
                      ) : null}
                      {item.disabledAt ? (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Desativado</span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-xs text-muted md:hidden">
                      {item.memberships.length
                        ? item.memberships.map((m) => `${m.tenantName} (${CHURCH_ROLE_LABEL[m.role]})`).join(", ")
                        : "Sem igreja"}
                    </p>
                  </td>
                  <td className="hidden px-5 py-4 align-top md:table-cell">
                    {item.memberships.length ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {item.memberships.map((membership) => (
                          <li key={membership.tenantId} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_TONE[membership.role]}`}>
                            {membership.tenantName} · {CHURCH_ROLE_LABEL[membership.role]}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="hidden px-5 py-4 align-top text-muted sm:table-cell">{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">
        {result.value.length} usuário{result.value.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
