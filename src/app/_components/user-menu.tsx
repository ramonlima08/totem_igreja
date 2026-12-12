import Link from "next/link";

import { signOut } from "@/app/(auth)/actions";
import { requireUser } from "@/lib/session";

/** Usuário logado + atalhos. Lê a sessão: sempre dentro de <Suspense>. */
export async function UserMenu({ area }: { area: "admin" | "platform" }) {
  const user = await requireUser();

  return (
    <div className="space-y-3 rounded-2xl bg-white/10 p-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="truncate text-xs text-brand-100">{user.email}</p>
      </div>
      {user.isSuperAdmin ? (
        <Link
          href={area === "platform" ? "/admin" : "/platform/igrejas"}
          className="block text-xs font-semibold text-accent-300 hover:underline"
        >
          {area === "platform" ? "Ir para o painel da igreja →" : "Ir para a plataforma →"}
        </Link>
      ) : null}
      <Link href="/admin/senha" className="block text-xs font-semibold text-brand-100 hover:text-white">
        Alterar senha
      </Link>
      <form action={signOut}>
        <button type="submit" className="text-xs font-semibold text-brand-100 hover:text-white">
          Sair
        </button>
      </form>
    </div>
  );
}

export function UserMenuSkeleton() {
  return <div className="h-28 animate-pulse rounded-2xl bg-white/10" />;
}
