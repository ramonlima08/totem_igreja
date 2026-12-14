"use client";

import { CalendarDays, ChevronRight, Clock3, MapPin, Users, WifiOff } from "lucide-react";

import type { KioskItem, KioskModule } from "@/modules/kiosk/domain/snapshot";

import { Empty } from "./empty";
import { FramedImage } from "./kiosk-image";
import { WEEKDAYS, dateBadge, formatEventDate, formatTime } from "./format";
import type { Navigate } from "./kiosk-app";
import { useOnline } from "./use-online";
import { THEME_GRADIENT } from "./theme";

type Props = {
  kioskModule: Extract<KioskModule, { type: "enrollable" }>;
  itemId?: string;
  timezone: string;
  navigate: Navigate;
};

/** Capa nos cards da lista: faixa 16:9 (imagem vertical aparece inteira, com a cor do tema ao redor). */
const CARD_ASPECT = 16 / 9;

export function EnrollableView({ kioskModule, itemId, timezone, navigate }: Props) {
  const selected = itemId ? kioskModule.items.find((item) => item.id === itemId) : undefined;
  if (selected) return <ItemDetail kioskModule={kioskModule} item={selected} timezone={timezone} navigate={navigate} />;
  if (kioskModule.items.length === 0) return <Empty message="Nenhum item disponível no momento." />;

  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {kioskModule.items.map((item, index) => (
        <li key={item.id} className="animate-rise" style={{ animationDelay: `${Math.min(index, 10) * 60}ms` }}>
          <button
            type="button"
            onClick={() => navigate({ name: "module", moduleId: kioskModule.id, itemId: item.id })}
            className="flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] bg-white text-left shadow-sm ring-1 ring-brand-100/70 transition duration-200 ease-soft active:scale-[0.98]"
          >
            {item.cover ? (
              <FramedImage image={item.cover} aspect={CARD_ASPECT} backdrop={`bg-linear-to-br ${THEME_GRADIENT[item.theme]}`}>
                {item.startsAt ? (
                  <span className="absolute top-4 right-4">
                    <DateBadge iso={item.startsAt} timezone={timezone} />
                  </span>
                ) : null}
              </FramedImage>
            ) : (
              <div className={`relative flex min-h-36 items-end justify-between gap-4 bg-linear-to-br ${THEME_GRADIENT[item.theme]} p-6 text-white`}>
                <p className="text-3xl leading-tight font-extrabold">{item.title}</p>
                {item.startsAt ? <DateBadge iso={item.startsAt} timezone={timezone} /> : null}
              </div>
            )}
            <div className="flex flex-1 flex-col gap-4 p-6">
              {item.cover ? <p className="text-3xl leading-tight font-extrabold text-brand-900">{item.title}</p> : null}
              {item.summary ? <p className="text-xl text-ink/80">{item.summary}</p> : null}
              <div className="mt-auto flex flex-wrap items-center gap-2">
                {item.enrollmentOpen ? <Badge tone="brand">Inscrições abertas</Badge> : null}
                {item.limitedSpots ? <Badge tone="accent">Vagas limitadas</Badge> : null}
                {item.sessions.length ? (
                  <Badge tone="muted">
                    {item.sessions.map((session) => (session.weekday !== null ? WEEKDAYS[session.weekday] : "")).join(" e ")}
                  </Badge>
                ) : null}
                <ChevronRight className="ml-auto size-8 text-brand-400" aria-hidden="true" />
              </div>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ItemDetail({ kioskModule, item, timezone, navigate }: { kioskModule: Props["kioskModule"]; item: KioskItem; timezone: string; navigate: Navigate }) {
  const online = useOnline();
  // Regra combinada: vagas limitadas só com internet (a vaga é confirmada no servidor).
  const blockedOffline = item.limitedSpots && !online;

  return (
    <article className="animate-rise overflow-hidden rounded-[1.75rem] bg-white shadow-sm ring-1 ring-brand-100/70">
      <div className={`relative overflow-hidden bg-linear-to-br ${THEME_GRADIENT[item.theme]} p-10 text-white`}>
        <div aria-hidden="true" className="absolute -top-20 -right-16 size-72 rounded-full bg-white/10" />
        {/* Com capa: a imagem aparece inteira no próprio formato — ao lado do título no totem horizontal, acima no vertical. */}
        <div className={item.cover ? "relative flex gap-10 horizontal:flex-row horizontal:items-center vertical:flex-col" : "relative"}>
          {item.cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio
            <img
              src={item.cover.url}
              alt=""
              draggable={false}
              className="size-auto max-w-full rounded-2xl shadow-2xl horizontal:order-2 horizontal:max-h-[50vh] horizontal:max-w-[48%] vertical:max-h-[42vh] vertical:self-center"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold tracking-[0.2em] text-white/80 uppercase">{kioskModule.title}</p>
            <h2 className="mt-2 text-5xl leading-tight font-extrabold">{item.title}</h2>
            {item.summary ? <p className="mt-4 max-w-3xl text-2xl text-white/90">{item.summary}</p> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-8 p-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:p-10">
        <div className="space-y-5">
          {item.startsAt ? (
            <Info icon={<CalendarDays />} label="Quando">
              <span>{formatEventDate(item.startsAt, timezone)}</span>
              {item.endsAt ? <span className="block text-lg text-muted">até {formatEventDate(item.endsAt, timezone).toLowerCase()}</span> : null}
            </Info>
          ) : null}
          {item.sessions.length ? (
            <Info icon={<Clock3 />} label="Turmas">
              {item.sessions.map((session, index) => (
                <span key={index} className="block">
                  {session.weekday !== null ? WEEKDAYS[session.weekday] : session.startsOn} às {formatTime(session.startTime)}
                  {session.room ? ` · ${session.room}` : ""}
                </span>
              ))}
            </Info>
          ) : null}
          {item.location ? <Info icon={<MapPin />} label="Onde">{item.location}</Info> : null}
          {item.limitedSpots ? <Info icon={<Users />} label="Vagas">Limitadas — garanta a sua</Info> : null}
          {item.description ? <p className="pt-2 text-2xl leading-relaxed text-ink/80">{item.description}</p> : null}
        </div>

        {item.enrollmentOpen ? (
          <div className="self-start rounded-[1.5rem] bg-surface p-6 text-center">
            {blockedOffline ? (
              <div role="status" className="space-y-3">
                <WifiOff className="mx-auto size-12 text-accent-600" aria-hidden="true" />
                <p className="text-2xl font-bold text-brand-900">Instabilidade momentânea</p>
                <p className="text-lg text-muted">
                  As inscrições com vagas limitadas voltam em instantes. Se preferir, procure a recepção.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xl font-bold text-brand-900">Quer participar?</p>
                <p className="mt-1 text-lg text-muted">A inscrição leva menos de um minuto.</p>
                <button
                  type="button"
                  onClick={() =>
                    navigate({ name: "module", moduleId: kioskModule.id, itemId: item.id, form: { itemId: item.id, title: `Inscrição · ${item.title}` } })
                  }
                  className="mt-5 inline-flex min-h-touch w-full items-center justify-center rounded-2xl bg-brand-500 px-8 text-2xl font-extrabold text-white shadow-lg shadow-brand-500/30 transition active:scale-95"
                >
                  Quero me inscrever
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function DateBadge({ iso, timezone }: { iso: string; timezone: string }) {
  const { day, month, weekday } = dateBadge(iso, timezone);
  return (
    <span className="flex shrink-0 flex-col items-center rounded-2xl bg-white px-4 py-2 text-brand-900 shadow-lg">
      <span className="text-xs font-bold text-muted uppercase">{weekday}</span>
      <span className="text-3xl leading-none font-extrabold">{day}</span>
      <span className="text-sm font-bold text-accent-600">{month}</span>
    </span>
  );
}

function Badge({ tone, children }: { tone: "brand" | "accent" | "muted"; children: React.ReactNode }) {
  const tones = { brand: "bg-brand-50 text-brand-700", accent: "bg-accent-50 text-accent-800", muted: "bg-surface text-muted" };
  return <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${tones[tone]}`}>{children}</span>;
}

function Info({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 [&>svg]:size-7" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="text-sm font-bold tracking-wider text-muted uppercase">{label}</p>
        <div className="text-2xl font-semibold text-ink">{children}</div>
      </div>
    </div>
  );
}
