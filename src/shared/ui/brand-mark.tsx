/**
 * Marca do produto (Acolhe): um arco que é a porta do templo e dois braços abertos,
 * recebendo uma pessoa (o ponto) no centro. Usa as cores da igreja (brand/accent).
 */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" className="fill-brand-500" />
      <path
        d="M17 50V31a15 15 0 0 1 9.5-13.96M47 50V31a15 15 0 0 0-9.5-13.96"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className="stroke-white"
      />
      <circle cx="32" cy="40" r="6.5" className="fill-accent-300" />
    </svg>
  );
}
