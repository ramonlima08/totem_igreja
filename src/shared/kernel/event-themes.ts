/** Temas de cor dos cards de evento no totem (gravados em items.extra.theme). */
export const EVENT_THEMES = ["ocean", "sunset", "gold", "forest", "rose"] as const;
export type EventTheme = (typeof EVENT_THEMES)[number];

export const EVENT_THEME_LABEL: Record<EventTheme, string> = {
  ocean: "Oceano",
  sunset: "Pôr do sol",
  gold: "Dourado",
  forest: "Floresta",
  rose: "Rosa",
};

export const isEventTheme = (value: unknown): value is EventTheme =>
  typeof value === "string" && (EVENT_THEMES as readonly string[]).includes(value);
