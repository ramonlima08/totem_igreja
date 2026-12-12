import { Suspense } from "react";

import { UserMenu, UserMenuSkeleton } from "@/app/_components/user-menu";
import { NavLinks } from "@/shared/ui/nav-links";
import { PanelShell } from "@/shared/ui/panel-shell";

const NAV = [
  { href: "/admin", label: "Suas igrejas" },
  { href: "/admin/senha", label: "Alterar senha" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <PanelShell
      area="Painel da igreja"
      nav={<NavLinks items={NAV} />}
      user={
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu area="admin" />
        </Suspense>
      }
    >
      {children}
    </PanelShell>
  );
}
