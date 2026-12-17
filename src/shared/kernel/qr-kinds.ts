/**
 * Módulos do tipo "qrcodes" têm duas variantes: chaves Pix (dízimos e ofertas)
 * ou redes sociais e links. A variante fica em `config.qrKind`; módulos antigos,
 * sem ela, são reconhecidos pelo nome.
 */
export const QR_KINDS = ["pix", "links"] as const;
export type QrKind = (typeof QR_KINDS)[number];

const PIX_HINT = /d[ií]zimo|oferta|pix|contribu/i;

export function qrKindOf(module: { slug: string; title: string; config?: Record<string, unknown> | null }): QrKind {
  const configured = module.config?.qrKind;
  if (QR_KINDS.includes(configured as QrKind)) return configured as QrKind;
  return PIX_HINT.test(`${module.slug} ${module.title}`) ? "pix" : "links";
}
