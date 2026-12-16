import { Suspense } from "react";

import { UserMenu, UserMenuSkeleton } from "@/app/_components/user-menu";
import { NavLinks } from "@/shared/ui/nav-links";
import { PanelShell } from "@/shared/ui/panel-shell";

const NAV = [
  { href: "/platform/igrejas", label: "Igrejas" },
  { href: "/platform/usuarios", label: "Usuários" },
];

export default function PlatformLayout({ children }: LayoutProps<"/platform">) {
  return (
    <PanelShell
      area="Plataforma"
      nav={
        // usePathname em rota dinâmica (/platform/usuarios/[userId]) precisa de Suspense.
        <Suspense fallback={<div className="h-24 animate-pulse rounded-2xl bg-white/10" />}>
          <NavLinks items={NAV} />
        </Suspense>
      }
      user={
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu area="platform" />
        </Suspense>
      }
    >
      {children}
    </PanelShell>
  );
}
