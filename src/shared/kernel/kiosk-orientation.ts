/** Como a tela do totem fica montada. A igreja escolhe; o totem monta o layout por ela. */
export const KIOSK_ORIENTATIONS = ["landscape", "portrait"] as const;
export type KioskOrientation = (typeof KIOSK_ORIENTATIONS)[number];

export const DEFAULT_KIOSK_ORIENTATION: KioskOrientation = "landscape";

export const KIOSK_ORIENTATION_LABEL: Record<KioskOrientation, string> = {
  landscape: "Horizontal",
  portrait: "Vertical",
};

/** Tamanho ideal (em pixels) de uma arte de tela cheia para cada orientação. */
export const FULLSCREEN_SIZE: Record<KioskOrientation, string> = {
  landscape: "1920 × 1080",
  portrait: "1080 × 1920",
};

export const isKioskOrientation = (value: unknown): value is KioskOrientation =>
  typeof value === "string" && (KIOSK_ORIENTATIONS as readonly string[]).includes(value);
