// Formatação de datas e horários no fuso da igreja (o tablet pode estar em outro fuso).
import type { Service } from "@/modules/kiosk/domain/snapshot";

export const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type ZonedNow = { weekday: number; minutes: number; hour: number };

/** Dia da semana e minutos do dia "agora" no fuso informado. */
export function zonedNow(timezone: string, date = new Date()): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const hour = Number(get("hour"));
  return { weekday, hour, minutes: hour * 60 + Number(get("minute")) };
}

export function greeting(timezone: string): string {
  const { hour } = zonedNow(timezone);
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Hora "19:30" → "19h30"; "18:00" → "18h". */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  return minutes === "00" ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
}

export function dayLabel(daysAhead: number, weekday: number): string {
  if (daysAhead === 0) return "Hoje";
  if (daysAhead === 1) return "Amanhã";
  return WEEKDAYS[weekday];
}

/** Próximo culto a partir de agora (inclui o que está acontecendo). */
export function nextService(services: Service[], timezone: string): { service: Service; daysAhead: number } | null {
  if (services.length === 0) return null;
  const now = zonedNow(timezone);
  let best: { service: Service; daysAhead: number; score: number } | null = null;
  for (const service of services) {
    const end = toMinutes(service.endTime ?? service.startTime) || toMinutes(service.startTime) + 90;
    let daysAhead = (service.weekday - now.weekday + 7) % 7;
    if (daysAhead === 0 && end <= now.minutes) daysAhead = 7;
    const score = daysAhead * 1440 + toMinutes(service.startTime);
    if (!best || score < best.score) best = { service, daysAhead, score };
  }
  return best && { service: best.service, daysAhead: best.daysAhead };
}

export function isHappeningNow(service: Service, timezone: string): boolean {
  const now = zonedNow(timezone);
  const start = toMinutes(service.startTime);
  const end = service.endTime ? toMinutes(service.endTime) : start + 90;
  return service.weekday === now.weekday && now.minutes >= start && now.minutes < end;
}

export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Terça-feira, 15 de dezembro às 18h" */
export function formatEventDate(iso: string, timezone: string): string {
  const text = new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(":", "h")
    .replace(/h00$/, "h");
  return capitalizeFirst(text);
}

export function dateBadge(iso: string, timezone: string): { day: string; month: string; weekday: string } {
  const date = new Date(iso);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: timezone, ...options }).format(date);
  return {
    day: format({ day: "2-digit" }),
    month: format({ month: "short" }).replace(".", "").toUpperCase(),
    weekday: format({ weekday: "short" }).replace(".", ""),
  };
}

/** Telefone BR enquanto digita: (21) 99999-9999 */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function initials(name: string): string {
  const words = name.replace(/^(Pr|Pra|Ev|Miss|Dc|Ir)\.\s*/i, "").split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.at(-1)?.[0] ?? "")).toUpperCase();
}

/** uuid v4 sem crypto.randomUUID (indisponível em http:// fora do localhost, como no tablet). */
export function uuidV4(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
