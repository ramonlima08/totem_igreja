import { Suspense } from "react";

import { UserMenu, UserMenuSkeleton } from "@/app/_components/user-menu";
import { PanelShell } from "@/shared/ui/panel-shell";

const NAV = [
  { href: "/admin", label: "Início" },
  { href: "/admin/senha", label: "Alterar senha" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <PanelShell
      area="Painel da igreja"
      nav={NAV}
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
