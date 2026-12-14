"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { KioskModule, KioskSnapshot } from "@/modules/kiosk/domain/snapshot";

import { Home } from "./home";
import { ModuleScreen } from "./module-screen";
import { Standby } from "./standby";
import { SuccessScreen } from "./success-screen";

/** Telas do totem. A navegação fica toda no aparelho: troca instantânea e pronta para offline. */
export type Screen =
  | { name: "standby" }
  | { name: "home" }
  | { name: "module"; moduleId: string; itemId?: string; form?: { itemId?: string; lifeGroupId?: string; title: string } }
  | { name: "success"; title: string; message: string };

export type Navigate = (screen: Screen) => void;

/** Sem toque por esse tempo, volta para o descanso (formulário ganha mais tempo). */
const IDLE_MS = 60_000;
const IDLE_FORM_MS = 120_000;

export function KioskApp({ snapshot }: { snapshot: KioskSnapshot }) {
  const [screen, setScreen] = useState<Screen>({ name: "standby" });
  const [screenKey, setScreenKey] = useState(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = useCallback<Navigate>((next) => {
    setScreen(next);
    setScreenKey((key) => key + 1);
  }, []);

  const resetIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (screen.name === "standby") return;
    const timeout = screen.name === "module" && screen.form ? IDLE_FORM_MS : IDLE_MS;
    idleTimer.current = setTimeout(() => navigate({ name: "standby" }), timeout);
  }, [navigate, screen]);

  useEffect(() => {
    resetIdle();
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [resetIdle]);

  const moduleById = (id: string): KioskModule | undefined => snapshot.modules.find((module) => module.id === id);

  return (
    <div
      className="kiosk fixed inset-0 overflow-hidden bg-surface text-ink"
      data-orientation={snapshot.tenant.orientation}
      onPointerDown={resetIdle}
      onKeyDown={resetIdle}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div key={screenKey} className={screenKey === 0 ? "h-full" : "h-full animate-screen-in"}>
        {screen.name === "standby" && <Standby snapshot={snapshot} onWake={() => navigate({ name: "home" })} />}
        {screen.name === "home" && <Home snapshot={snapshot} navigate={navigate} />}
        {screen.name === "module" && (() => {
          const kioskModule = moduleById(screen.moduleId);
          return kioskModule ? (
            <ModuleScreen snapshot={snapshot} kioskModule={kioskModule} screen={screen} navigate={navigate} />
          ) : (
            <Home snapshot={snapshot} navigate={navigate} />
          );
        })()}
        {screen.name === "success" && <SuccessScreen screen={screen} onDone={() => navigate({ name: "home" })} />}
      </div>
    </div>
  );
}
