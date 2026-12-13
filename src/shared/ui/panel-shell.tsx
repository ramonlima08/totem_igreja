import type { ReactNode } from "react";

import { BrandMark } from "./brand-mark";

type PanelShellProps = {
  area: string;
  /** Navegação da área (ex.: <NavLinks items={...} />). */
  nav: ReactNode;
  user: ReactNode;
  children: ReactNode;
};

/** Estrutura do painel: barra lateral azul (topo no celular) e conteúdo claro. */
export function PanelShell({ area, nav, user, children }: PanelShellProps) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col gap-6 bg-brand-800 p-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:overscroll-contain lg:p-6 [scrollbar-color:rgb(255_255_255/0.25)_transparent] [scrollbar-width:thin]">
        <div className="flex items-center gap-3">
          <BrandMark size={36} />
          <div className="leading-tight">
            <p className="font-bold">Totem Igreja</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-300">{area}</p>
          </div>
        </div>
        {nav}
        <div className="lg:mt-auto">{user}</div>
      </aside>
      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-800">{title}</h1>
        {description ? <p className="mt-1 text-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
