import type { FormSchema, ModuleTypeKey } from "@/shared/kernel/module-types";

/** Módulo que toda igreja nova recebe. A igreja pode renomear, ordenar e desativar. */
export type DefaultModule = {
  slug: string;
  title: string;
  subtitle: string;
  icon: string;
  moduleType: ModuleTypeKey;
  formSchema?: FormSchema;
  /** Configuração do módulo (ex.: tipo de envio que ele gera na caixa de entrada). */
  config?: Record<string, unknown>;
};

const VISITOR_FORM: FormSchema = {
  fields: [
    { name: "nome", label: "Seu nome", type: "text", required: true },
    { name: "telefone", label: "WhatsApp", type: "phone", required: true },
    { name: "bairro", label: "Bairro", type: "text", required: false },
    {
      name: "como_conheceu",
      label: "Como conheceu a igreja?",
      type: "select",
      required: false,
      options: ["Amigo ou familiar", "Redes sociais", "Passei em frente", "Outro"],
    },
  ],
};

const PRAYER_FORM: FormSchema = {
  fields: [
    { name: "nome", label: "Seu nome (opcional)", type: "text", required: false },
    { name: "telefone", label: "WhatsApp (opcional)", type: "phone", required: false },
    { name: "pedido", label: "Seu pedido de oração", type: "textarea", required: true },
  ],
};

const ENROLLMENT_FORM: FormSchema = {
  fields: [
    { name: "nome", label: "Nome completo", type: "text", required: true },
    { name: "telefone", label: "WhatsApp", type: "phone", required: true },
  ],
};

/** Menu padrão do totem, na ordem em que aparece. */
export const DEFAULT_MODULES: readonly DefaultModule[] = [
  { slug: "nossa-igreja", title: "Nossa igreja", subtitle: "Conheça nossa história", icon: "church", moduleType: "page" },
  { slug: "lideranca", title: "Nossa liderança", subtitle: "Pastores e líderes", icon: "users", moduleType: "people" },
  { slug: "cultos", title: "Cultos", subtitle: "Dias e horários", icon: "calendar-clock", moduleType: "schedule" },
  { slug: "eventos", title: "Eventos", subtitle: "Próximos eventos", icon: "calendar-heart", moduleType: "enrollable", formSchema: ENROLLMENT_FORM },
  { slug: "grupos-de-vida", title: "Grupos de Vida", subtitle: "Encontre um perto de você", icon: "home", moduleType: "directory" },
  { slug: "ministerios", title: "Ministérios", subtitle: "Sirva com seus dons", icon: "hand-heart", moduleType: "enrollable", formSchema: ENROLLMENT_FORM, config: { submissionKind: "volunteer" } },
  { slug: "sou-visitante", title: "Sou visitante", subtitle: "Queremos te conhecer", icon: "hand-wave", moduleType: "form", formSchema: VISITOR_FORM },
  { slug: "batismo", title: "Batismo", subtitle: "Dê o próximo passo", icon: "droplets", moduleType: "enrollable", formSchema: ENROLLMENT_FORM },
  { slug: "escola-da-palavra", title: "Escola da Palavra", subtitle: "Cursos e turmas", icon: "book-open", moduleType: "enrollable", formSchema: ENROLLMENT_FORM },
  { slug: "pedidos-de-oracao", title: "Pedidos de oração", subtitle: "Vamos orar por você", icon: "heart-handshake", moduleType: "form", formSchema: PRAYER_FORM, config: { submissionKind: "prayer" } },
  { slug: "dizimos-e-ofertas", title: "Dízimos e ofertas", subtitle: "Contribua via Pix", icon: "qr-code", moduleType: "qrcodes", config: { qrKind: "pix" } },
  { slug: "testemunhos", title: "Testemunhos", subtitle: "Histórias de fé", icon: "play-circle", moduleType: "media" },
  { slug: "fale-conosco", title: "Fale conosco", subtitle: "Endereço e contatos", icon: "message-circle", moduleType: "page" },
  { slug: "redes-sociais", title: "Redes sociais", subtitle: "Siga a igreja", icon: "share", moduleType: "qrcodes", config: { qrKind: "links" } },
];
