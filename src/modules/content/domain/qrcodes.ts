import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ContentErrors } from "./errors";

// Módulos de QR Codes (tipo "qrcodes"): redes sociais e links, e chaves Pix (dízimos e ofertas).

export const LINK_KINDS = ["instagram", "youtube", "facebook", "tiktok", "whatsapp", "site", "phone", "email", "other"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];
export const LINK_KIND_LABEL: Record<LinkKind, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  site: "Site",
  phone: "Telefone",
  email: "E-mail",
  other: "Outro link",
};
/** Dica do que digitar em cada tipo (o painel completa o endereço). */
export const LINK_KIND_HINT: Record<LinkKind, string> = {
  instagram: "@perfil ou endereço completo",
  youtube: "@canal ou endereço completo",
  facebook: "nome da página ou endereço completo",
  tiktok: "@perfil ou endereço completo",
  whatsapp: "(21) 99999-9999",
  site: "www.suaigreja.com.br",
  phone: "(21) 3333-3333",
  email: "contato@suaigreja.com.br",
  other: "https://…",
};

export const PIX_KEY_TYPES = ["cpf", "cnpj", "email", "phone", "random"] as const;
export type PixKeyType = (typeof PIX_KEY_TYPES)[number];
export const PIX_KEY_TYPE_LABEL: Record<PixKeyType, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  phone: "Celular",
  random: "Chave aleatória",
};

export type QrLink = { id: string; label: string; kind: LinkKind; value: string; active: boolean };
export type QrLinkInput = Omit<QrLink, "id">;

export type PixKey = {
  id: string;
  label: string;
  keyType: PixKeyType;
  keyValue: string;
  receiverName: string;
  receiverCity: string;
  description: string | null;
  active: boolean;
};
export type PixKeyInput = Omit<PixKey, "id">;

/** Limites do BR Code (nome 25, cidade 15, chave 77) e de leitura no totem. */
export const QR_LIMITS = { label: 40, linkValue: 300, receiverName: 25, receiverCity: 15, description: 40, email: 77 } as const;

const clean = (value: string | null | undefined) => value?.trim() ?? "";
const digits = (value: string) => value.replace(/\D/g, "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** Telefone brasileiro → só dígitos com DDI 55 (null se não parece telefone). */
function brazilPhone(value: string): string | null {
  let number = digits(value);
  if (number.length === 10 || number.length === 11) number = `55${number}`;
  return /^55\d{10,11}$/.test(number) ? number : null;
}

function handle(value: string): string {
  return value.replace(/^@/, "").replace(/\/+$/, "");
}

/**
 * Completa o que a pessoa digitou até virar o endereço que o QR Code abre
 * (ex.: "@igreja" no Instagram → https://www.instagram.com/igreja/).
 */
export function linkTarget(kind: LinkKind, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const isUrl = /^https?:\/\//i.test(value);
  switch (kind) {
    case "instagram":
      return isUrl ? value : `https://www.instagram.com/${handle(value)}/`;
    case "tiktok":
      return isUrl ? value : `https://www.tiktok.com/@${handle(value)}`;
    case "youtube":
      return isUrl ? value : `https://www.youtube.com/@${handle(value)}`;
    case "facebook":
      return isUrl ? value : `https://www.facebook.com/${handle(value)}`;
    case "whatsapp": {
      if (isUrl) return value;
      const phone = brazilPhone(value);
      return phone ? `https://wa.me/${phone}` : null;
    }
    case "phone": {
      if (/^tel:/i.test(value)) return value;
      const phone = brazilPhone(value);
      return phone ? `tel:+${phone}` : null;
    }
    case "email": {
      const email = value.replace(/^mailto:/i, "").toLowerCase();
      return EMAIL.test(email) ? `mailto:${email}` : null;
    }
    default:
      return HAS_SCHEME.test(value) ? value : `https://${value}`;
  }
}

function isValidTarget(target: string): boolean {
  try {
    const url = new URL(target);
    if (url.protocol === "http:" || url.protocol === "https:") return url.hostname.includes(".");
    return url.protocol === "tel:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

export function validateLink(input: QrLinkInput): Result<QrLinkInput, DomainError> {
  if (!LINK_KINDS.includes(input.kind)) return err(ContentErrors.invalid("kind", "Escolha o tipo do link."));
  const label = clean(input.label);
  if (!label) return err(ContentErrors.required("label", "Informe o nome que aparece no totem."));
  if (label.length > QR_LIMITS.label) return err(ContentErrors.tooLong("label", QR_LIMITS.label));
  if (!clean(input.value)) return err(ContentErrors.required("value", "Informe o endereço."));
  const value = linkTarget(input.kind, input.value);
  if (!value || !isValidTarget(value)) {
    const message =
      input.kind === "whatsapp" || input.kind === "phone"
        ? "Telefone inválido. Use DDD e número, ex.: (21) 99999-9999."
        : input.kind === "email"
          ? "E-mail inválido."
          : "Endereço inválido.";
    return err(ContentErrors.invalid("value", message));
  }
  if (value.length > QR_LIMITS.linkValue) return err(ContentErrors.tooLong("value", QR_LIMITS.linkValue));
  return ok({ label, kind: input.kind, value, active: Boolean(input.active) });
}

function checkDigits(base: string, weights: number[]): number {
  const sum = weights.reduce((total, weight, index) => total + Number(base[index]) * weight, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidCpf(value: string): boolean {
  if (!/^\d{11}$/.test(value) || /^(\d)\1{10}$/.test(value)) return false;
  const first = checkDigits(value, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = checkDigits(value, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return value.endsWith(`${first}${second}`);
}

export function isValidCnpj(value: string): boolean {
  if (!/^\d{14}$/.test(value) || /^(\d)\1{13}$/.test(value)) return false;
  const first = checkDigits(value, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = checkDigits(value, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return value.endsWith(`${first}${second}`);
}

/** Chave no formato que o Banco Central espera (CPF/CNPJ só dígitos, celular +55…). */
export function normalizePixKey(type: PixKeyType, raw: string): Result<string, DomainError> {
  const value = raw.trim();
  const invalid = (message: string) => err(ContentErrors.invalid("keyValue", message));
  if (!value) return err(ContentErrors.required("keyValue", "Informe a chave Pix."));
  switch (type) {
    case "cpf": {
      const cpf = digits(value);
      return isValidCpf(cpf) ? ok(cpf) : invalid("CPF inválido.");
    }
    case "cnpj": {
      const cnpj = digits(value);
      return isValidCnpj(cnpj) ? ok(cnpj) : invalid("CNPJ inválido.");
    }
    case "email": {
      const email = value.toLowerCase();
      return EMAIL.test(email) && email.length <= QR_LIMITS.email ? ok(email) : invalid("E-mail inválido.");
    }
    case "phone": {
      const phone = brazilPhone(value);
      return phone && phone.length === 13 ? ok(`+${phone}`) : invalid("Celular inválido. Use DDD e número, ex.: (21) 99999-9999.");
    }
    case "random": {
      const key = value.toLowerCase();
      return UUID.test(key) ? ok(key) : invalid("Chave aleatória inválida (são 32 letras e números com hifens).");
    }
  }
}

export function validatePixKey(input: PixKeyInput): Result<PixKeyInput, DomainError> {
  if (!PIX_KEY_TYPES.includes(input.keyType)) return err(ContentErrors.invalid("keyType", "Escolha o tipo da chave."));
  const label = clean(input.label);
  if (!label) return err(ContentErrors.required("label", "Informe o nome que aparece no totem."));
  if (label.length > QR_LIMITS.label) return err(ContentErrors.tooLong("label", QR_LIMITS.label));
  const key = normalizePixKey(input.keyType, input.keyValue);
  if (!key.ok) return key;
  const receiverName = clean(input.receiverName);
  if (!receiverName) return err(ContentErrors.required("receiverName", "Informe o nome do favorecido, como está no banco."));
  if (receiverName.length > QR_LIMITS.receiverName) return err(ContentErrors.tooLong("receiverName", QR_LIMITS.receiverName));
  const receiverCity = clean(input.receiverCity);
  if (!receiverCity) return err(ContentErrors.required("receiverCity", "Informe a cidade."));
  if (receiverCity.length > QR_LIMITS.receiverCity) return err(ContentErrors.tooLong("receiverCity", QR_LIMITS.receiverCity));
  const description = clean(input.description);
  if (description.length > QR_LIMITS.description) return err(ContentErrors.tooLong("description", QR_LIMITS.description));
  return ok({
    label,
    keyType: input.keyType,
    keyValue: key.value,
    receiverName,
    receiverCity,
    description: description || null,
    active: Boolean(input.active),
  });
}
