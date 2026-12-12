"use client";

import { CalendarDays, Clock3, MapPin, Hand } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { KioskSnapshot } from "@/modules/kiosk/domain/snapshot";
import { BrandMark } from "@/shared/ui/brand-mark";

import { Clock } from "./clock";
import { dayLabel, formatEventDate, formatTime, nextService } from "./format";
import { THEME_GRADIENT } from "./theme";

const SLIDE_MS = 8000;

type Slide =
  | { kind: "welcome" }
  | { kind: "service"; title: string; when: string; location: string | null; description: string | null }
  | { kind: "event"; id: string; label: string; title: string; summary: string | null; when: string | null; location: string | null; gradient: string };

/**
 * Modo descanso: carrossel com boas-vindas, próximo culto e eventos em destaque.
 * Não depende de rede: tudo vem do snapshot já carregado no aparelho.
 */
export function Standby({ snapshot, onWake }: { snapshot: KioskSnapshot; onWake: () => void }) {
  const { tenant } = snapshot;
  const slides = useMemo(() => buildSlides(snapshot), [snapshot]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[index % slides.length];

  return (
    <button
      type="button"
      onClick={onWake}
      aria-label="Toque para começar"
      className="relative block h-full w-full overflow-hidden bg-brand-950 text-left text-white"
    >
      <div key={index} className="absolute inset-0 animate-slide-in">
        <SlideView slide={slide} tenantName={tenant.name} />
      </div>

      <header className="absolute inset-x-0 top-0 flex items-start justify-between p-8 lg:p-12">
        <div className="flex items-center gap-4">
          <BrandMark size={56} />
          <div>
            <p className="text-2xl font-extrabold tracking-tight">{tenant.name}</p>
            <p className="text-sm font-semibold tracking-[0.25em] text-accent-300 uppercase">Seja bem-vindo</p>
          </div>
        </div>
        <Clock timezone={tenant.timezone} showDate className="text-right text-6xl font-extrabold lg:text-7xl" />
      </header>

      <footer className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-6 p-8 lg:p-12">
        <div className="flex gap-2" aria-hidden="true">
          {slides.map((_, dot) => (
            <span
              key={dot}
              className={`h-1.5 overflow-hidden rounded-full bg-white/25 transition-all duration-500 ${dot === index % slides.length ? "w-12" : "w-4"}`}
            >
              {dot === index % slides.length ? (
                <span
                  key={index}
                  className="block h-full origin-left animate-progress rounded-full bg-accent-300"
                  style={{ animationDuration: `${SLIDE_MS}ms` }}
                />
              ) : null}
            </span>
          ))}
        </div>
        <span className="inline-flex animate-breathe items-center gap-3 rounded-full bg-white px-8 py-4 text-xl font-bold text-brand-800 shadow-2xl shadow-black/30">
          <Hand className="size-7 text-accent-500" aria-hidden="true" />
          Toque na tela para começar
        </span>
      </footer>
    </button>
  );
}

function SlideView({ slide, tenantName }: { slide: Slide; tenantName: string }) {
  const gradient =
    slide.kind === "event" ? slide.gradient : slide.kind === "service" ? "from-brand-950 via-brand-800 to-brand-500" : "from-brand-950 via-brand-700 to-accent-500";

  return (
    <div className={`relative h-full w-full bg-linear-to-br ${gradient}`}>
      <Decor />
      <div className="relative flex h-full flex-col justify-center px-10 pt-32 pb-44 lg:px-20">
        {slide.kind === "welcome" && (
          <div className="max-w-4xl">
            <p className="animate-rise text-2xl font-semibold text-accent-300">Que alegria ter você aqui!</p>
            <h1 className="mt-4 animate-rise text-6xl leading-[1.05] font-extrabold [animation-delay:120ms] lg:text-8xl">
              Você faz parte da família {tenantName}
            </h1>
            <p className="mt-6 max-w-2xl animate-rise text-2xl text-white/80 [animation-delay:240ms]">
              Conheça nossos cultos, eventos e ministérios. Toque na tela e descubra seu lugar.
            </p>
          </div>
        )}

        {slide.kind === "service" && (
          <div className="max-w-4xl">
            <Label>Próximo culto</Label>
            <h1 className="mt-4 animate-rise text-6xl leading-[1.05] font-extrabold [animation-delay:120ms] lg:text-8xl">{slide.title}</h1>
            <Meta icon={<Clock3 />} delay={240}>
              {slide.when}
            </Meta>
            {slide.location ? <Meta icon={<MapPin />} delay={320}>{slide.location}</Meta> : null}
            {slide.description ? <p className="mt-6 animate-rise text-2xl text-white/75 [animation-delay:400ms]">{slide.description}</p> : null}
          </div>
        )}

        {slide.kind === "event" && (
          <div className="max-w-4xl">
            <Label>{slide.label}</Label>
            <h1 className="mt-4 animate-rise text-6xl leading-[1.05] font-extrabold [animation-delay:120ms] lg:text-8xl">{slide.title}</h1>
            {slide.summary ? <p className="mt-6 animate-rise text-2xl text-white/85 [animation-delay:200ms] lg:text-3xl">{slide.summary}</p> : null}
            {slide.when ? <Meta icon={<CalendarDays />} delay={280}>{slide.when}</Meta> : null}
            {slide.location ? <Meta icon={<MapPin />} delay={360}>{slide.location}</Meta> : null}
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex animate-rise rounded-full bg-white/15 px-5 py-2 text-lg font-bold tracking-[0.2em] text-accent-200 uppercase">
      {children}
    </span>
  );
}

function Meta({ icon, delay, children }: { icon: React.ReactNode; delay: number; children: React.ReactNode }) {
  return (
    <p className="mt-5 flex animate-rise items-center gap-3 text-2xl font-semibold lg:text-3xl" style={{ animationDelay: `${delay}ms` }}>
      <span className="text-accent-300 [&>svg]:size-8" aria-hidden="true">{icon}</span>
      {children}
    </p>
  );
}

/** Formas suaves ao fundo, em movimento lento (só transform). */
function Decor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-1/4 -right-1/4 size-[70vmax] animate-drift rounded-full bg-white/[0.07]" />
      <div className="absolute -bottom-1/3 -left-1/4 size-[55vmax] animate-drift rounded-full bg-black/[0.12] [animation-delay:-9s]" />
      <svg className="absolute right-[8%] bottom-[18%] w-[22vmin] text-white/10" viewBox="0 0 40 40" fill="currentColor">
        <path d="M18 4h4v12h12v4H22v16h-4V20H6v-4h12z" />
      </svg>
    </div>
  );
}

function buildSlides({ modules, tenant }: KioskSnapshot): Slide[] {
  const slides: Slide[] = [{ kind: "welcome" }];

  const services = modules.flatMap((module) => (module.type === "schedule" ? module.services : []));
  const next = nextService(services, tenant.timezone);
  if (next) {
    slides.push({
      kind: "service",
      title: next.service.title,
      when: `${dayLabel(next.daysAhead, next.service.weekday)} às ${formatTime(next.service.startTime)}`,
      location: next.service.location,
      description: next.service.description,
    });
  }

  const featured = modules
    .flatMap((module) => (module.type === "enrollable" ? module.items.map((item) => ({ item, module })) : []))
    .filter(({ item }) => item.showInStandby)
    .sort((a, b) => (a.item.startsAt ?? "").localeCompare(b.item.startsAt ?? ""));

  for (const { item, module } of featured) {
    slides.push({
      kind: "event",
      id: item.id,
      label: item.enrollmentOpen ? "Inscrições abertas" : module.title,
      title: item.title,
      summary: item.summary,
      when: item.startsAt ? formatEventDate(item.startsAt, tenant.timezone) : null,
      location: item.location,
      gradient: THEME_GRADIENT[item.theme],
    });
  }
  return slides;
}
