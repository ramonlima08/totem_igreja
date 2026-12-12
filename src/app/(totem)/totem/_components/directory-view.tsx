"use client";

import { Clock3, House, MapPin, Users } from "lucide-react";
import { useMemo, useState } from "react";

import type { KioskModule } from "@/modules/kiosk/domain/snapshot";

import { Empty } from "./empty";
import { WEEKDAYS, formatTime } from "./format";
import type { Navigate } from "./kiosk-app";

type Props = { kioskModule: Extract<KioskModule, { type: "directory" }>; navigate: Navigate };

export function DirectoryView({ kioskModule, navigate }: Props) {
  const [neighborhood, setNeighborhood] = useState<string | null>(null);
  const [audience, setAudience] = useState<string | null>(null);

  const neighborhoods = useMemo(
    () => [...new Set(kioskModule.groups.map((group) => group.neighborhood).filter(Boolean) as string[])].sort(),
    [kioskModule.groups],
  );
  const audiences = useMemo(
    () => [...new Set(kioskModule.groups.map((group) => group.audience).filter(Boolean) as string[])].sort(),
    [kioskModule.groups],
  );
  const groups = kioskModule.groups.filter(
    (group) => (!neighborhood || group.neighborhood === neighborhood) && (!audience || group.audience === audience),
  );

  if (kioskModule.groups.length === 0) return <Empty message="Grupos em breve." />;

  return (
    <div className="space-y-6">
      <div className="animate-rise space-y-4 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-brand-100/70">
        <Filter label="Bairro" options={neighborhoods} value={neighborhood} onChange={setNeighborhood} />
        <Filter label="Para quem" options={audiences} value={audience} onChange={setAudience} />
      </div>

      {groups.length === 0 ? (
        <Empty message="Nenhum grupo com esses filtros. Tente outro bairro." />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {groups.map((group, index) => (
            <li
              key={group.id}
              className="flex animate-rise flex-col gap-4 rounded-[1.75rem] bg-white p-7 shadow-sm ring-1 ring-brand-100/70"
              style={{ animationDelay: `${Math.min(index, 10) * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-4">
                <p className="text-2xl font-extrabold text-brand-900">{group.name}</p>
                {group.audience ? <span className="rounded-full bg-accent-50 px-3 py-1.5 text-sm font-bold text-accent-800">{group.audience}</span> : null}
              </div>
              <ul className="space-y-2 text-xl text-ink/80">
                <li className="flex items-center gap-3">
                  <Clock3 className="size-6 text-brand-500" aria-hidden="true" />
                  {WEEKDAYS[group.weekday]} às {formatTime(group.startTime)}
                </li>
                {group.neighborhood ? (
                  <li className="flex items-center gap-3">
                    <MapPin className="size-6 text-brand-500" aria-hidden="true" />
                    {group.neighborhood}
                  </li>
                ) : null}
                {group.hostName ? (
                  <li className="flex items-center gap-3">
                    <House className="size-6 text-brand-500" aria-hidden="true" />
                    {group.hostName}
                  </li>
                ) : null}
              </ul>
              <button
                type="button"
                onClick={() =>
                  navigate({ name: "module", moduleId: kioskModule.id, form: { lifeGroupId: group.id, title: `Quero participar · ${group.name}` } })
                }
                className="mt-auto inline-flex min-h-touch items-center justify-center gap-2 rounded-2xl bg-brand-500 text-xl font-bold text-white transition active:scale-95"
              >
                <Users className="size-6" aria-hidden="true" /> Quero participar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Filter({ label, options, value, onChange }: { label: string; options: string[]; value: string | null; onChange: (value: string | null) => void }) {
  if (options.length === 0) return null;
  const chip = (active: boolean) =>
    `min-h-14 rounded-full px-6 text-lg font-bold transition active:scale-95 ${active ? "bg-brand-500 text-white" : "bg-surface text-brand-800"}`;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="w-28 text-sm font-bold tracking-wider text-muted uppercase">{label}</span>
      <button type="button" className={chip(value === null)} onClick={() => onChange(null)}>
        Todos
      </button>
      {options.map((option) => (
        <button key={option} type="button" className={chip(value === option)} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}
