import type { FormSchema } from "@/shared/kernel/module-types";

/** Formulário usado quando o módulo/item não define um (ex.: "Quero participar" de um Grupo de Vida). */
export const DEFAULT_CONTACT_FORM: FormSchema = {
  fields: [
    { name: "nome", label: "Seu nome", type: "text", required: true },
    { name: "telefone", label: "WhatsApp", type: "phone", required: true },
  ],
};
