import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";

// Páginas de conteúdo (módulos do tipo "page": Nossa igreja, Fale conosco), feitas de blocos.

export type SectionKind = "text" | "quote" | "values" | "contact" | "image";
/** Blocos que o painel cria e edita (imagem depende do envio de arquivos, que ainda não existe). */
export const EDITABLE_KINDS = ["text", "quote", "values", "contact"] as const;
export type EditableKind = (typeof EDITABLE_KINDS)[number];

export const SECTION_KIND_LABEL: Record<SectionKind, string> = {
  text: "Texto",
  quote: "Versículo / citação",
  values: "Lista de valores",
  contact: "Contatos",
  image: "Imagem",
};

export type ValueItem = { title: string; text: string };
export type ContactData = { address: string | null; phone: string | null; whatsapp: string | null; email: string | null };

export type PageSection = {
  /** null = bloco novo, ainda não gravado */
  id: string | null;
  kind: SectionKind;
  title: string | null;
  body: string | null;
  items: ValueItem[];
  contact: ContactData;
  /** Aparece no totem? (publicado; oculto = rascunho) */
  visible: boolean;
};

export type PageModule = { id: string; slug: string; title: string };

export const PAGE_LIMITS = {
  sections: 30,
  title: 100,
  textBody: 3000,
  quoteBody: 400,
  contactBody: 300,
  items: 12,
  itemTitle: 60,
  itemText: 200,
  address: 200,
  phone: 30,
  email: 120,
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
};

export const EMPTY_CONTACT: ContactData = { address: null, phone: null, whatsapp: null, email: null };

export function newSection(kind: EditableKind): PageSection {
  return {
    id: null,
    kind,
    title: null,
    body: null,
    items: kind === "values" ? [{ title: "", text: "" }] : [],
    contact: EMPTY_CONTACT,
    visible: true,
  };
}

function tooLong(index: number, label: string, max: number): DomainError {
  return ContentErrors.invalid(`sections.${index}`, `Bloco ${index + 1}: ${label} com no máximo ${max} caracteres.`);
}

function validateSection(section: PageSection, index: number): Result<PageSection, DomainError> {
  const at = (message: string) => ContentErrors.invalid(`sections.${index}`, `Bloco ${index + 1}: ${message}`);
  const title = clean(section.title);
  if (title && title.length > PAGE_LIMITS.title) return err(tooLong(index, "título", PAGE_LIMITS.title));
  const body = clean(section.body);
  const base = { id: section.id, kind: section.kind, title, body, items: [] as ValueItem[], contact: EMPTY_CONTACT, visible: Boolean(section.visible) };

  switch (section.kind) {
    case "image":
      // Mantido como está (só ordem e visibilidade mudam por aqui).
      return ok({ ...base, title: section.title, body: section.body });
    case "text":
      if (!body) return err(at("escreva o texto."));
      if (body.length > PAGE_LIMITS.textBody) return err(tooLong(index, "texto", PAGE_LIMITS.textBody));
      return ok(base);
    case "quote":
      if (!body) return err(at("escreva o versículo ou a citação."));
      if (body.length > PAGE_LIMITS.quoteBody) return err(tooLong(index, "citação", PAGE_LIMITS.quoteBody));
      return ok(base);
    case "values": {
      const items = section.items
        .map((item) => ({ title: clean(item.title) ?? "", text: clean(item.text) ?? "" }))
        .filter((item) => item.title || item.text);
      if (items.length === 0) return err(at("adicione pelo menos um item."));
      if (items.length > PAGE_LIMITS.items) return err(at(`use no máximo ${PAGE_LIMITS.items} itens.`));
      for (const item of items) {
        if (!item.title) return err(at("todo item precisa de um título."));
        if (item.title.length > PAGE_LIMITS.itemTitle) return err(tooLong(index, "título do item", PAGE_LIMITS.itemTitle));
        if (item.text.length > PAGE_LIMITS.itemText) return err(tooLong(index, "texto do item", PAGE_LIMITS.itemText));
      }
      return ok({ ...base, body: null, items });
    }
    case "contact": {
      if (body && body.length > PAGE_LIMITS.contactBody) return err(tooLong(index, "texto", PAGE_LIMITS.contactBody));
      const contact: ContactData = {
        address: clean(section.contact.address),
        phone: clean(section.contact.phone),
        whatsapp: clean(section.contact.whatsapp),
        email: clean(section.contact.email)?.toLowerCase() ?? null,
      };
      if (!contact.address && !contact.phone && !contact.whatsapp && !contact.email) return err(at("preencha pelo menos um contato."));
      if (contact.address && contact.address.length > PAGE_LIMITS.address) return err(tooLong(index, "endereço", PAGE_LIMITS.address));
      for (const phone of [contact.phone, contact.whatsapp]) {
        if (phone && phone.length > PAGE_LIMITS.phone) return err(tooLong(index, "telefone", PAGE_LIMITS.phone));
      }
      if (contact.email && (contact.email.length > PAGE_LIMITS.email || !EMAIL.test(contact.email))) return err(at("e-mail inválido."));
      return ok({ ...base, contact });
    }
  }
}

/** Valida a página inteira (os blocos, na ordem em que vão aparecer). */
export function validatePage(sections: PageSection[]): Result<PageSection[], DomainError> {
  if (sections.length > PAGE_LIMITS.sections) {
    return err(ContentErrors.invalid("sections", `Use no máximo ${PAGE_LIMITS.sections} blocos.`));
  }
  const valid: PageSection[] = [];
  for (const [index, section] of sections.entries()) {
    const result = validateSection(section, index);
    if (!result.ok) return result;
    valid.push(result.value);
  }
  return ok(valid);
}

/** Bloco → colunas data do banco (o totem lê data.items e data.address/phone/whatsapp/email). */
export function sectionData(section: PageSection): Record<string, unknown> {
  if (section.kind === "values") return { items: section.items };
  if (section.kind === "contact") {
    return Object.fromEntries(Object.entries(section.contact).filter(([, value]) => value !== null));
  }
  return {};
}

/** Colunas data do banco → campos do bloco. */
export function fromData(kind: SectionKind, data: Record<string, unknown>): Pick<PageSection, "items" | "contact"> {
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);
  const items = kind === "values" && Array.isArray(data.items)
    ? (data.items as Record<string, unknown>[]).map((item) => ({ title: String(item.title ?? ""), text: String(item.text ?? "") }))
    : [];
  const contact = kind === "contact"
    ? { address: text(data.address), phone: text(data.phone), whatsapp: text(data.whatsapp), email: text(data.email) }
    : EMPTY_CONTACT;
  return { items, contact };
}
