"use client";

import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";

import type { KioskSnapshot } from "@/modules/kiosk/domain/snapshot";
import { BrandMark } from "@/shared/ui/brand-mark";

import { Clock } from "./clock";
import { dayLabel, formatEventDate, formatTime, greeting, isHappeningNow, nextService } from "./format";
import { ModuleIcon } from "@/shared/ui/icons";
import type { Navigate } from "./kiosk-app";
import { THEME_GRADIENT, TILE_TONES } from "./theme";

export function Home({ snapshot, navigate }: { snapshot: KioskSnapshot; navigate: Navigate }) {
  const { tenant, modules } = snapshot;

  const scheduleModule = modules.find((module) => module.type === "schedule");
  const services = scheduleModule?.type === "schedule" ? scheduleModule.services : [];
  const next = nextService(services, tenant.timezone);

  const upcoming = modules
    .flatMap((module) => (module.type === "enrollable" ? module.items.map((item) => ({ item, moduleId: module.id })) : []))
    .filter(({ item }) => item.showInStandby && item.startsAt)
    .sort((a, b) => a.item.startsAt!.localeCompare(b.item.startsAt!))[0];

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="relative shrink-0 overflow-hidden bg-linear-to-br from-brand-900 via-brand-700 to-brand-500 px-8 pt-8 pb-28 text-white lg:px-12">
        <div aria-hidden="true" className="absolute -top-32 -right-24 size-96 rounded-full bg-white/[0.07]" />
        <div className="relative flex items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <BrandMark size={52} />
            <div>
              <p className="text-lg font-semibold text-brand-100">{greeting(tenant.timezone)}! Seja bem-vindo à</p>
              <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{tenant.name}</h1>
            </div>
          </div>
          <Clock timezone={tenant.timezone} showDate className="text-right text-5xl font-extrabold" />
        </div>

        <div className="relative mt-8 flex flex-wrap gap-3">
          {next && scheduleModule ? (
            <button
              type="button"
              onClick={() => navigate({ name: "module", moduleId: scheduleModule.id })}
              className="inline-flex min-h-touch items-center gap-3 rounded-full bg-white/15 px-6 text-lg font-semibold transition active:scale-95"
            >
              <Clock3 className="size-6 text-accent-300" aria-hidden="true" />
              {isHappeningNow(next.service, tenant.timezone) ? "Acontecendo agora" : "Próximo culto"}:{" "}
              <strong>
                {next.service.title} · {dayLabel(next.daysAhead, next.service.weekday)} {formatTime(next.service.startTime)}
              </strong>
            </button>
          ) : null}
        </div>
      </header>

      <main className="relative -mt-20 flex-1 px-6 pb-10 lg:px-10">
        {upcoming ? (
          <button
            type="button"
            onClick={() => navigate({ name: "module", moduleId: upcoming.moduleId, itemId: upcoming.item.id })}
            className={`mb-6 flex w-full animate-rise items-center justify-between gap-6 overflow-hidden rounded-[1.75rem] bg-linear-to-r ${THEME_GRADIENT[upcoming.item.theme]} p-7 text-left text-white shadow-xl shadow-brand-900/20 transition active:scale-[0.99] lg:p-8`}
          >
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-[0.2em] text-white/80 uppercase">Em destaque</p>
              <p className="mt-1 truncate text-3xl font-extrabold lg:text-4xl">{upcoming.item.title}</p>
              <p className="mt-2 flex items-center gap-2 text-lg font-semibold text-white/90">
                <CalendarDays className="size-5" aria-hidden="true" />
                {formatEventDate(upcoming.item.startsAt!, tenant.timezone)}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-lg font-bold text-brand-800">
              Saiba mais <ArrowRight className="size-5" aria-hidden="true" />
            </span>
          </button>
        ) : null}

        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
          {modules.map((module, index) => (
            <li key={module.id} className="animate-rise" style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}>
              <button
                type="button"
                onClick={() => navigate({ name: "module", moduleId: module.id })}
                className="flex h-full min-h-40 w-full flex-col justify-between gap-4 rounded-[1.75rem] bg-white p-6 text-left shadow-sm ring-1 ring-brand-100/70 transition duration-200 ease-soft active:scale-95 active:bg-brand-50"
              >
                <span className={`inline-flex size-16 items-center justify-center rounded-2xl ${TILE_TONES[index % TILE_TONES.length]}`}>
                  <ModuleIcon name={module.icon} className="size-9" />
                </span>
                <span>
                  <span className="block text-xl leading-tight font-bold text-brand-900 lg:text-2xl">{module.title}</span>
                  {module.subtitle ? <span className="mt-1 block text-base text-muted">{module.subtitle}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
