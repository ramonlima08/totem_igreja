import type { EventTheme } from "@/shared/kernel/event-themes";

/** Degradês dos cards de evento (classes inteiras para o Tailwind encontrar). */
export const THEME_GRADIENT: Record<EventTheme, string> = {
  ocean: "from-brand-900 via-brand-700 to-brand-400",
  sunset: "from-[#3b1f4a] via-[#b4456b] to-[#f0a35e]",
  gold: "from-brand-900 via-accent-700 to-accent-300",
  forest: "from-[#0f2f2a] via-[#1f6b55] to-[#7cc39a]",
  rose: "from-[#3a1630] via-[#9c3d6a] to-[#f2a7b8]",
};
