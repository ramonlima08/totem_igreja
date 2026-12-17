"use client";

import { ArrowLeft } from "lucide-react";

import type { KioskModule, KioskSnapshot } from "@/modules/kiosk/domain/snapshot";

import { DirectoryView } from "./directory-view";
import { EnrollableView } from "./enrollable-view";
import { ModuleIcon } from "@/shared/ui/icons";
import { KioskForm } from "./kiosk-form";
import type { Navigate, Screen } from "./kiosk-app";
import { MediaView, PageView, PeopleView, LinksView, PixView, ScheduleView } from "./views";

type ModuleScreenProps = {
  snapshot: KioskSnapshot;
  kioskModule: KioskModule;
  screen: Extract<Screen, { name: "module" }>;
  navigate: Navigate;
};

export function ModuleScreen({ snapshot, kioskModule, screen, navigate }: ModuleScreenProps) {
  const timezone = snapshot.tenant.timezone;
  const backToModule = () => navigate({ name: "module", moduleId: kioskModule.id });
  const back = screen.form
    ? () => navigate({ name: "module", moduleId: kioskModule.id, itemId: screen.form?.itemId })
    : screen.itemId
      ? backToModule
      : () => navigate({ name: "home" });

  const isFormModule = kioskModule.type === "form";

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-5 bg-linear-to-r from-brand-900 to-brand-600 px-6 py-5 text-white lg:px-10">
        <button
          type="button"
          onClick={back}
          className="inline-flex min-h-touch items-center gap-2 rounded-full bg-white/15 pr-6 pl-4 text-lg font-bold transition active:scale-95"
        >
          <ArrowLeft className="size-7" aria-hidden="true" />
          Voltar
        </button>
        <span className="hidden size-14 items-center justify-center rounded-2xl bg-white/10 sm:inline-flex">
          <ModuleIcon name={kioskModule.icon} className="size-8 text-accent-300" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold lg:text-4xl">{screen.form?.title ?? kioskModule.title}</h1>
          {!screen.form && kioskModule.subtitle ? <p className="truncate text-lg text-brand-100">{kioskModule.subtitle}</p> : null}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          {screen.form || isFormModule ? (
            <KioskForm
              tenantSlug={snapshot.tenant.slug}
              kioskModule={kioskModule}
              itemId={screen.form?.itemId}
              lifeGroupId={screen.form?.lifeGroupId}
              navigate={navigate}
            />
          ) : (
            <ModuleContent kioskModule={kioskModule} itemId={screen.itemId} timezone={timezone} navigate={navigate} />
          )}
        </div>
      </main>
    </div>
  );
}

function ModuleContent({
  kioskModule,
  itemId,
  timezone,
  navigate,
}: {
  kioskModule: KioskModule;
  itemId?: string;
  timezone: string;
  navigate: Navigate;
}) {
  switch (kioskModule.type) {
    case "page":
      return <PageView sections={kioskModule.sections} />;
    case "people":
      return <PeopleView people={kioskModule.people} />;
    case "schedule":
      return <ScheduleView services={kioskModule.services} timezone={timezone} />;
    case "enrollable":
      return <EnrollableView kioskModule={kioskModule} itemId={itemId} timezone={timezone} navigate={navigate} />;
    case "directory":
      return <DirectoryView kioskModule={kioskModule} navigate={navigate} />;
    case "qrcodes":
      return kioskModule.qrKind === "pix" ? <PixView pix={kioskModule.pix} /> : <LinksView links={kioskModule.links} />;
    case "media":
      return <MediaView testimonies={kioskModule.testimonies} />;
    case "form":
      return null;
  }
}
