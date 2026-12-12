/** Tipos de módulo suportados pelo totem. Cada um tem um "motor" de tela próprio. */
export const MODULE_TYPE_KEYS = [
  "page", // página de conteúdo: Nossa igreja, Fale conosco
  "people", // lista de pessoas: Liderança
  "schedule", // agenda recorrente: Cultos
  "enrollable", // itens com inscrição: Eventos, Batismo, Escola da Palavra, Ministérios
  "directory", // busca com filtros: Grupos de Vida
  "form", // formulário: Sou visitante, Pedidos de oração
  "qrcodes", // QR Codes: Dízimos e ofertas, Redes sociais
  "media", // mídia: Testemunhos
] as const;

export type ModuleTypeKey = (typeof MODULE_TYPE_KEYS)[number];

/** Campo de formulário configurável pela igreja (visitante, inscrição, oração…). */
export type FormField = {
  name: string;
  label: string;
  type: "text" | "phone" | "email" | "textarea" | "select" | "checkbox" | "date";
  required: boolean;
  options?: string[];
};

export type FormSchema = { fields: FormField[] };
