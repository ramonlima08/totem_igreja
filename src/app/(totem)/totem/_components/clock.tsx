"use client";

import { useEffect, useState } from "react";

import { capitalizeFirst } from "./format";

/** Relógio no fuso da igreja. Só aparece depois de montar (evita diferença com o servidor). */
export function Clock({ timezone, className, showDate = false }: { timezone: string; className?: string; showDate?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return <span className={className}>&nbsp;</span>;

  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: timezone, hour: "2-digit", minute: "2-digit" }).format(now);
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" }).format(now);

  return (
    <span className={className}>
      <span className="block tabular-nums">{time}</span>
      {showDate ? <span className="block text-[0.32em] font-semibold tracking-wide opacity-80">{capitalizeFirst(date)}</span> : null}
    </span>
  );
}
