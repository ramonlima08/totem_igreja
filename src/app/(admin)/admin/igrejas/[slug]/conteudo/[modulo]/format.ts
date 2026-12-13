// Datas dos itens no fuso da igreja (o mesmo resultado no servidor e no navegador).

const capitalizeFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Sáb, 24 de dez. de 2026 · 19h30" */
export function formatMoment(date: Date, timeZone: string): string {
  const day = new Intl.DateTimeFormat("pt-BR", { timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(date)
    .replace(":", "h")
    .replace(/h00$/, "h");
  return `${capitalizeFirst(day.replace(".,", ","))} · ${time}`;
}

/** Período de um item: início, ou início → término. */
export function formatPeriod(startsAt: Date | null, endsAt: Date | null, timeZone: string): string | null {
  if (!startsAt && !endsAt) return null;
  if (startsAt && endsAt) return `${formatMoment(startsAt, timeZone)} até ${formatMoment(endsAt, timeZone)}`;
  if (startsAt) return formatMoment(startsAt, timeZone);
  return `Até ${formatMoment(endsAt!, timeZone)}`;
}
