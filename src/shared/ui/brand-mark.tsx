/** Marca do produto: cruz estilizada sobre o azul petróleo com detalhe dourado. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" className="fill-brand-500" />
      <path d="M18 9h4v8h8v4h-8v10h-4V21h-8v-4h8z" className="fill-white" />
      <circle cx="31" cy="9" r="3" className="fill-accent-300" />
    </svg>
  );
}
