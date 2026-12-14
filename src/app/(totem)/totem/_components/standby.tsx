"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Hand } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { KioskImage, KioskSnapshot } from "@/modules/kiosk/domain/snapshot";
import type { KioskOrientation } from "@/shared/kernel/kiosk-orientation";
import { BrandMark } from "@/shared/ui/brand-mark";

import { Clock } from "./clock";
import { dayLabel, formatEventDate, formatTime, nextService } from "./format";
import { fitFor, stretchOf, useScreenAspect } from "./kiosk-image";
import { THEME_GRADIENT } from "./theme";

const SLIDE_MS = 8000;
const SECOND_MS = 1000;

const WELCOME_GRADIENT = "from-brand-950 via-brand-700 to-accent-500";
const SERVICE_GRADIENT = "from-brand-950 via-brand-800 to-brand-500";
const ART_GRADIENT = "from-brand-950 via-brand-900 to-brand-700";

/**
 * Arte pronta costuma ter texto perto da borda: só preenche a tela quando o formato é quase igual.
 * Com diferença pequena (ex.: 16:9 num tablet 16:10) aparece inteira com faixas finas;
 * com diferença grande (cartaz vertical num totem horizontal) vira um cartaz no centro.
 */
const ART_FILL_STRETCH = 1.04;
const ART_FULL_SCREEN_STRETCH = 1.3;

/** Proporção da tela antes de medir o aparelho (renderização no servidor). */
const DEFAULT_ASPECT: Record<KioskOrientation, number> = { landscape: 16 / 9, portrait: 9 / 16 };

type Slide = { durationMs: number } & (
  | { kind: "welcome" }
  | { kind: "art"; image: KioskImage }
  | { kind: "service"; title: string; when: string; location: string | null; description: string | null; cover: KioskImage | null }
  | {
      kind: "event";
      id: string;
      label: string;
      title: string;
      summary: string | null;
      when: string | null;
      location: string | null;
      gradient: string;
      cover: KioskImage | null;
    }
);

/**
 * Modo descanso: carrossel com boas-vindas, próximo culto, eventos em destaque e artes.
 * Tocar em qualquer lugar abre o menu; as setas laterais só avançam ou voltam o slide.
 * Não depende de rede: tudo vem do snapshot já carregado no aparelho.
 */
export function Standby({ snapshot, onWake }: { snapshot: KioskSnapshot; onWake: () => void }) {
  const { tenant } = snapshot;
  const slides = useMemo(() => buildSlides(snapshot), [snapshot]);
  const [index, setIndex] = useState(0);
  const slide = slides[index % slides.length];
  const screenAspect = useScreenAspect() ?? DEFAULT_ASPECT[tenant.orientation];

  const step = (delta: number) => setIndex((current) => (current + delta + slides.length) % slides.length);

  // Cada slide fica o seu tempo (as artes têm o tempo escolhido no painel).
  // Avançar ou voltar pelas setas recomeça a contagem do slide novo.
  useEffect(() => {
    const timer = setTimeout(() => setIndex((current) => (current + 1) % slides.length), slide.durationMs);
    return () => clearTimeout(timer);
  }, [index, slide.durationMs, slides.length]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-brand-950 text-white">
      <button
        type="button"
        onClick={onWake}
        aria-label="Toque para começar"
        className="absolute inset-0 block text-left"
      >
        <div key={index} className="absolute inset-0 animate-slide-in">
          <SlideView slide={slide} tenantName={tenant.name} screenAspect={screenAspect} />
        </div>
        {/* Escurece topo e base para o relógio e o convite ao toque ficarem legíveis sobre fotos. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-linear-to-b from-black/45 to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-black/45 to-transparent" />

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
                    style={{ animationDuration: `${slide.durationMs}ms` }}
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
      {/* Fora do botão de começar: as setas só trocam o slide, não abrem o menu. */}
      {slides.length > 1 ? (
        <>
          <SlideArrow side="left" label="Slide anterior" onClick={() => step(-1)} />
          <SlideArrow side="right" label="Próximo slide" onClick={() => step(1)} />
        </>
      ) : null}
    </div>
  );
}

function SlideArrow({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform active:scale-90 lg:size-20 ${side === "left" ? "left-4 lg:left-6" : "right-4 lg:right-6"}`}
    >
      <Icon className="size-9 lg:size-11" aria-hidden="true" />
    </button>
  );
}

function SlideView({ slide, tenantName, screenAspect }: { slide: Slide; tenantName: string; screenAspect: number }) {
  if (slide.kind === "art") return <ArtSlide image={slide.image} screenAspect={screenAspect} />;

  const gradient = slide.kind === "event" ? slide.gradient : slide.kind === "service" ? SERVICE_GRADIENT : WELCOME_GRADIENT;
  const cover = slide.kind === "welcome" ? null : slide.cover;
  const text = <SlideText slide={slide} tenantName={tenantName} compact={false} />;

  // Sem imagem: card colorido de sempre.
  if (!cover) {
    return (
      <div className={`relative h-full w-full bg-linear-to-br ${gradient}`}>
        <Decor />
        <div className="relative flex h-full flex-col justify-center px-24 pt-32 pb-44 lg:px-32">{text}</div>
      </div>
    );
  }

  // Imagem no formato da tela: ocupa tudo, com o texto sobre ela.
  if (fitFor(cover, screenAspect) === "cover") {
    return (
      <div className="relative h-full w-full bg-brand-950">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio */}
        <img src={cover.url} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-black/75 via-black/35 to-transparent vertical:bg-linear-to-t" />
        <div className="relative flex h-full flex-col justify-end px-24 pt-32 pb-44 lg:px-32">{text}</div>
      </div>
    );
  }

  // Formato diferente da tela (ex.: cartaz vertical num totem horizontal): imagem inteira ao lado do texto.
  return (
    <div className={`relative h-full w-full bg-linear-to-br ${gradient}`}>
      <Decor />
      <div className="relative flex h-full gap-10 px-24 pt-40 pb-44 horizontal:flex-row horizontal:items-center vertical:flex-col lg:px-32">
        <div className="min-w-0 flex-1 vertical:order-2 vertical:flex-none">
          <SlideText slide={slide} tenantName={tenantName} compact />
        </div>
        <div className="relative min-h-0 horizontal:h-full horizontal:w-[42%] vertical:order-1 vertical:w-full vertical:flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio */}
          <img src={cover.url} alt="" draggable={false} className="absolute inset-0 size-full animate-rise object-contain drop-shadow-2xl" />
        </div>
      </div>
    </div>
  );
}

/** Arte pronta da igreja: tela cheia quando tem o formato da tela; senão inteira, sobre o fundo da igreja. */
function ArtSlide({ image, screenAspect }: { image: KioskImage; screenAspect: number }) {
  const stretch = stretchOf(image, screenAspect);
  const placement =
    stretch <= ART_FILL_STRETCH
      ? "absolute inset-0 size-full object-cover"
      : stretch <= ART_FULL_SCREEN_STRETCH
        ? "absolute inset-0 size-full object-contain"
        : "absolute inset-x-0 top-28 bottom-40 m-auto size-auto max-h-[calc(100%-17rem)] max-w-[calc(100%-5rem)] object-contain drop-shadow-2xl";
  return (
    <div className={`relative h-full w-full bg-linear-to-br ${ART_GRADIENT}`}>
      {stretch > ART_FULL_SCREEN_STRETCH ? <Decor /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio */}
      <img src={image.url} alt="" draggable={false} className={placement} />
    </div>
  );
}

/** compact: título menor quando divide a tela com a imagem. */
function SlideText({ slide, tenantName, compact }: { slide: Exclude<Slide, { kind: "art" }>; tenantName: string; compact: boolean }) {
  const heading = compact ? "text-5xl lg:text-6xl" : "text-6xl lg:text-8xl";
  return (
    <>
      {slide.kind === "welcome" && (
        <div className="max-w-4xl">
          <p className="animate-rise text-2xl font-semibold text-accent-300">Que alegria ter você aqui!</p>
          <h1 className={`mt-4 animate-rise leading-[1.05] font-extrabold [animation-delay:120ms] ${heading}`}>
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
          <h1 className={`mt-4 animate-rise leading-[1.05] font-extrabold [animation-delay:120ms] ${heading}`}>{slide.title}</h1>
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
          <h1 className={`mt-4 animate-rise leading-[1.05] font-extrabold [animation-delay:120ms] ${heading}`}>{slide.title}</h1>
          {slide.summary ? <p className="mt-6 animate-rise text-2xl text-white/85 [animation-delay:200ms] lg:text-3xl">{slide.summary}</p> : null}
          {slide.when ? <Meta icon={<CalendarDays />} delay={280}>{slide.when}</Meta> : null}
          {slide.location ? <Meta icon={<MapPin />} delay={360}>{slide.location}</Meta> : null}
        </div>
      )}
    </>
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

function buildSlides({ modules, tenant, standby }: KioskSnapshot): Slide[] {
  const slides: Slide[] = [{ kind: "welcome", durationMs: SLIDE_MS }];

  const services = modules.flatMap((module) => (module.type === "schedule" ? module.services : []));
  const next = nextService(services, tenant.timezone);
  if (next) {
    slides.push({
      kind: "service",
      durationMs: SLIDE_MS,
      cover: next.service.cover,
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
      durationMs: SLIDE_MS,
      cover: item.cover,
      id: item.id,
      label: item.enrollmentOpen ? "Inscrições abertas" : module.title,
      title: item.title,
      summary: item.summary,
      when: item.startsAt ? formatEventDate(item.startsAt, tenant.timezone) : null,
      location: item.location,
      gradient: THEME_GRADIENT[item.theme],
    });
  }

  for (const art of standby) slides.push({ kind: "art", durationMs: art.durationS * SECOND_MS, image: art.image });
  return slides;
}
