"use client";

import { Clock3, Mail, MapPin, MessageCircle, Phone, Quote, ScanLine } from "lucide-react";
import { useState } from "react";

import type { Leader, PageSection, PixOption, QrLink, Service, Testimony } from "@/modules/kiosk/domain/snapshot";

import { Empty } from "./empty";
import { FramedImage } from "./kiosk-image";
import { WEEKDAYS, formatTime, initials, isHappeningNow, zonedNow } from "./format";
import { LinkIcon } from "@/shared/ui/icons";

const card = "rounded-[1.75rem] bg-white p-8 shadow-sm ring-1 ring-brand-100/70";
const rise = (index: number) => ({ animationDelay: `${Math.min(index, 10) * 60}ms` });

// ------------------------------------------------------------- página

export function PageView({ sections }: { sections: PageSection[] }) {
  if (sections.length === 0) return <Empty message="Conteúdo em breve." />;
  return (
    <div className="space-y-6">
      {sections.map((section, index) => (
        <section key={index} className="animate-rise" style={rise(index)}>
          <Section section={section} />
        </section>
      ))}
    </div>
  );
}

function Section({ section }: { section: PageSection }) {
  switch (section.kind) {
    case "quote":
      return (
        <figure className="relative overflow-hidden rounded-[1.75rem] bg-linear-to-br from-brand-900 to-brand-600 p-10 text-white">
          <Quote className="absolute -top-2 right-6 size-32 text-white/10" aria-hidden="true" />
          <blockquote className="relative text-3xl leading-snug font-semibold lg:text-4xl">“{section.body}”</blockquote>
          {section.title ? <figcaption className="relative mt-6 text-xl font-bold text-accent-300">{section.title}</figcaption> : null}
        </figure>
      );
    case "values": {
      const values = (section.data.items as { title: string; text: string }[] | undefined) ?? [];
      return (
        <div className={card}>
          {section.title ? <h2 className="mb-6 text-3xl font-extrabold text-brand-800">{section.title}</h2> : null}
          <ul className="grid gap-4 sm:grid-cols-2">
            {values.map((value) => (
              <li key={value.title} className="rounded-2xl bg-surface p-6">
                <p className="text-2xl font-bold text-brand-700">{value.title}</p>
                <p className="mt-1 text-lg text-muted">{value.text}</p>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case "contact": {
      const data = section.data as { address?: string; phone?: string; whatsapp?: string; email?: string };
      const rows = [
        { icon: MapPin, label: "Endereço", value: data.address },
        { icon: Phone, label: "Telefone", value: data.phone },
        { icon: MessageCircle, label: "WhatsApp", value: data.whatsapp },
        { icon: Mail, label: "E-mail", value: data.email },
      ].filter((row) => row.value);
      return (
        <div className={card}>
          {section.title ? <h2 className="text-3xl font-extrabold text-brand-800">{section.title}</h2> : null}
          {section.body ? <p className="mt-2 text-xl text-muted">{section.body}</p> : null}
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {rows.map(({ icon: Icon, label, value }) => (
              <li key={label} className="flex items-start gap-4 rounded-2xl bg-surface p-5">
                <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon className="size-7" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold tracking-wider text-muted uppercase">{label}</span>
                  <span className="block text-xl font-semibold text-ink">{value}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    default:
      return (
        <div className={card}>
          {section.title ? <h2 className="text-3xl font-extrabold text-brand-800">{section.title}</h2> : null}
          {section.body ? <p className="mt-4 text-2xl leading-relaxed text-ink/80">{section.body}</p> : null}
        </div>
      );
  }
}

// ------------------------------------------------------------- liderança

const AVATAR_GRADIENTS = [
  "from-brand-700 to-brand-400",
  "from-accent-700 to-accent-300",
  "from-[#3355b8] to-[#7f9cf5]",
  "from-[#9c3d6a] to-[#f2a7b8]",
  "from-[#1f6b55] to-[#7cc39a]",
];

export function PeopleView({ people }: { people: Leader[] }) {
  if (people.length === 0) return <Empty message="Em breve você vai conhecer nossa liderança." />;
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {people.map((person, index) => (
        <li key={person.id} className={`${card} animate-rise text-center`} style={rise(index)}>
          {person.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio; dispensa a otimização da hospedagem
            <img src={person.photoUrl} alt="" draggable={false} className="mx-auto size-28 rounded-full object-cover object-[50%_25%] shadow-lg" />
          ) : (
            <span
              className={`mx-auto flex size-28 items-center justify-center rounded-full bg-linear-to-br ${AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length]} text-4xl font-extrabold text-white shadow-lg`}
            >
              {initials(person.name)}
            </span>
          )}
          <p className="mt-5 text-2xl font-bold text-brand-900">{person.name}</p>
          {person.roleTitle ? <p className="mt-1 text-lg font-semibold text-accent-600">{person.roleTitle}</p> : null}
          {person.bio ? <p className="mt-3 text-lg text-muted">{person.bio}</p> : null}
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------- cultos

export function ScheduleView({ services, timezone }: { services: Service[]; timezone: string }) {
  if (services.length === 0) return <Empty message="Horários em breve." />;
  const today = zonedNow(timezone).weekday;
  const days = [...new Set(services.map((service) => service.weekday))].sort(
    (a, b) => ((a - today + 7) % 7) - ((b - today + 7) % 7),
  );

  return (
    <div className="space-y-6">
      {days.map((weekday, dayIndex) => (
        <section key={weekday} className="animate-rise" style={rise(dayIndex)}>
          <h2 className="mb-3 flex items-center gap-3 text-2xl font-extrabold text-brand-800">
            {WEEKDAYS[weekday]}
            {weekday === today ? <span className="rounded-full bg-accent-300 px-3 py-1 text-sm font-bold text-brand-900">Hoje</span> : null}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {services
              .filter((service) => service.weekday === weekday)
              .map((service) => {
                const live = isHappeningNow(service, timezone);
                return (
                  <li key={service.id} className={`${card} ${service.cover ? "space-y-5 p-5!" : ""} ${live ? "ring-2 ring-accent-400" : ""}`}>
                    {service.cover ? (
                      <FramedImage
                        image={service.cover}
                        aspect={16 / 9}
                        backdrop="bg-linear-to-br from-brand-900 via-brand-700 to-brand-500"
                        className="rounded-2xl"
                      />
                    ) : null}
                    <div className="flex items-center gap-6">
                      <span className="flex min-w-28 flex-col items-center rounded-2xl bg-brand-500 px-4 py-4 text-white">
                        <Clock3 className="size-6 opacity-80" aria-hidden="true" />
                        <span className="mt-1 text-3xl font-extrabold">{formatTime(service.startTime)}</span>
                      </span>
                      <span className="min-w-0">
                        {live ? <span className="mb-1 inline-block text-sm font-bold tracking-wider text-accent-600 uppercase">● Acontecendo agora</span> : null}
                        <span className="block text-2xl font-bold text-brand-900">{service.title}</span>
                        {service.description ? <span className="mt-1 block text-lg text-muted">{service.description}</span> : null}
                        {service.location ? (
                          <span className="mt-2 flex items-center gap-1.5 text-base font-semibold text-brand-600">
                            <MapPin className="size-4" aria-hidden="true" /> {service.location}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ------------------------------------------------------------- testemunhos

export function MediaView({ testimonies }: { testimonies: Testimony[] }) {
  if (testimonies.length === 0) return <Empty message="Testemunhos em breve." />;
  return (
    <ul className="grid gap-5 lg:grid-cols-2">
      {testimonies.map((testimony, index) => (
        <li key={testimony.id} className={`${card} relative animate-rise overflow-hidden`} style={rise(index)}>
          <Quote className="absolute top-6 right-6 size-16 text-accent-200" aria-hidden="true" />
          <h2 className="pr-16 text-3xl font-extrabold text-brand-800">{testimony.title}</h2>
          {testimony.body ? <p className="mt-4 text-2xl leading-relaxed text-ink/80">“{testimony.body}”</p> : null}
          {testimony.personName ? <p className="mt-6 text-xl font-bold text-accent-600">— {testimony.personName}</p> : null}
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------- QR Codes

export function QrCodesView({ links, pix }: { links: QrLink[]; pix: PixOption[] }) {
  const [selectedPix, setSelectedPix] = useState(0);
  const current = pix[selectedPix];
  if (!current && links.length === 0) return <Empty message="Em breve." />;

  return (
    <div className="space-y-8">
      {current ? (
        <section className="grid animate-rise items-center gap-8 rounded-[1.75rem] bg-white p-8 shadow-sm ring-1 ring-brand-100/70 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            {pix.length > 1 ? (
              <div className="mb-6 flex flex-wrap gap-3">
                {pix.map((option, index) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedPix(index)}
                    className={`min-h-touch rounded-full px-6 text-lg font-bold transition active:scale-95 ${
                      index === selectedPix ? "bg-brand-500 text-white" : "bg-surface text-brand-800"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
            <p className="text-sm font-bold tracking-[0.2em] text-accent-600 uppercase">Pix</p>
            <h2 className="mt-1 text-4xl font-extrabold text-brand-800">{current.label}</h2>
            {current.description ? <p className="mt-2 text-xl text-muted">{current.description}</p> : null}
            <ol className="mt-8 space-y-4 text-xl text-ink/80">
              {["Abra o app do seu banco", "Escolha pagar com Pix e “Ler QR Code”", "Aponte a câmera para o código ao lado"].map((step, index) => (
                <li key={step} className="flex items-center gap-4">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 font-extrabold text-brand-600">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-8 rounded-2xl bg-surface p-5 text-lg">
              <span className="block text-sm font-bold tracking-wider text-muted uppercase">Favorecido</span>
              <span className="font-semibold">{current.receiverName}</span>
              <span className="mt-3 block text-sm font-bold tracking-wider text-muted uppercase">Chave ({current.keyType})</span>
              <span className="font-semibold break-all">{current.keyValue}</span>
            </p>
          </div>
          <div key={current.id} className="animate-pop">
            <div className="qr-svg rounded-3xl bg-white p-4 shadow-xl ring-1 ring-brand-100" dangerouslySetInnerHTML={{ __html: current.qrSvg }} />
            <p className="mt-4 flex items-center justify-center gap-2 text-lg font-semibold text-brand-700">
              <ScanLine className="size-6" aria-hidden="true" /> Aponte a câmera aqui
            </p>
          </div>
        </section>
      ) : null}

      {links.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {links.map((link, index) => (
            <li key={link.id} className={`${card} animate-rise text-center`} style={rise(index)}>
              <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <LinkIcon kind={link.kind} className="size-8" />
              </span>
              <p className="mt-3 text-2xl font-bold text-brand-900">{link.label}</p>
              <div className="qr-svg mx-auto mt-4 max-w-48" dangerouslySetInnerHTML={{ __html: link.qrSvg }} />
              <p className="mt-3 text-base text-muted">Aponte a câmera do celular</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
