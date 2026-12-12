import { Suspense } from "react";

import { UserMenu, UserMenuSkeleton } from "@/app/_components/user-menu";
import { PanelShell } from "@/shared/ui/panel-shell";

const NAV = [{ href: "/platform/igrejas", label: "Igrejas" }];

export default function PlatformLayout({ children }: LayoutProps<"/platform">) {
  return (
    <PanelShell
      area="Plataforma"
      nav={NAV}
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
