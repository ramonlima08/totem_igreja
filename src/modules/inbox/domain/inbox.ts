import type { FormSchema } from "@/shared/kernel/module-types";

// Caixa de entrada: tudo o que chega do totem (visitante, oração, inscrições…).

export type SubmissionKind = "visitor" | "prayer" | "enrollment" | "volunteer" | "contact";
export type SubmissionStatus = "new" | "in_progress" | "done" | "archived";
export type EnrollmentStatus = "confirmed" | "waitlist" | "cancelled";

export const SUBMISSION_STATUSES = ["new", "in_progress", "done", "archived"] as const;
export const ENROLLMENT_STATUSES = ["confirmed", "waitlist", "cancelled"] as const;

export const KIND_LABEL: Record<SubmissionKind, string> = {
  visitor: "Visitante",
  prayer: "Pedido de oração",
  enrollment: "Inscrição",
  volunteer: "Voluntário",
  contact: "Contato",
};

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  new: "Nova",
  in_progress: "Em atendimento",
  done: "Atendida",
  archived: "Arquivada",
};

export const ENROLLMENT_LABEL: Record<EnrollmentStatus, string> = {
  confirmed: "Confirmada",
  waitlist: "Lista de espera",
  cancelled: "Cancelada",
};

/** Filtro da lista: "open" = novas e em atendimento. */
export type StatusFilter = "open" | SubmissionStatus | "all";
export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "open", label: "Abertas" },
  { value: "new", label: "Novas" },
  { value: "in_progress", label: "Em atendimento" },
  { value: "done", label: "Atendidas" },
  { value: "archived", label: "Arquivadas" },
  { value: "all", label: "Todas" },
];

export type InboxFilter = {
  status: StatusFilter;
  moduleId: string | null;
  itemId: string | null;
  /** Busca por nome ou telefone. */
  search: string | null;
};

export const PAGE_SIZE = 30;
export const EXPORT_LIMIT = 5000;
export const NOTE_MAX = 1000;

/** Módulo que recebe envios do totem, com quantas mensagens novas tem. */
export type InboxSource = { id: string; title: string; newCount: number; items: { id: string; title: string }[] };

/** Envio como vem do banco (o formulário usado é o do item, se houver, ou o do módulo). */
export type RawSubmission = {
  id: string;
  kind: SubmissionKind;
  moduleId: string;
  moduleTitle: string;
  itemTitle: string | null;
  lifeGroupName: string | null;
  data: Record<string, unknown>;
  schema: FormSchema | null;
  isAnonymous: boolean;
  status: SubmissionStatus;
  enrollmentStatus: EnrollmentStatus | null;
  receivedAt: Date;
  clientCreatedAt: Date | null;
  consentAt: Date | null;
};

export type InboxEntry = {
  id: string;
  kind: SubmissionKind;
  moduleTitle: string;
  /** Item (evento, curso…) ou grupo de vida a que se refere. */
  target: string | null;
  name: string;
  phone: string | null;
  preview: string | null;
  status: SubmissionStatus;
  enrollmentStatus: EnrollmentStatus | null;
  receivedAt: Date;
};

export type HistoryEvent = {
  type: "status_changed" | "assigned" | "note" | "notified";
  payload: Record<string, unknown>;
  userName: string | null;
  createdAt: Date;
};

export type InboxDetail = InboxEntry & {
  fields: { label: string; value: string }[];
  whatsapp: string | null;
  clientCreatedAt: Date | null;
  consentAt: Date | null;
  history: HistoryEvent[];
};

const asText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  return String(value).trim();
};

const DEFAULT_LABELS: Record<string, string> = { nome: "Nome", telefone: "WhatsApp" };

/** Campos preenchidos, na ordem e com os rótulos do formulário; extras no fim. */
export function fieldsOf(raw: Pick<RawSubmission, "data" | "schema">): { name: string; label: string; value: string }[] {
  const known = raw.schema?.fields ?? [];
  const listed = known.map((field) => ({ name: field.name, label: field.label, value: asText(raw.data[field.name]) }));
  const extras = Object.keys(raw.data)
    .filter((name) => !known.some((field) => field.name === name))
    .map((name) => ({ name, label: DEFAULT_LABELS[name] ?? name, value: asText(raw.data[name]) }));
  return [...listed, ...extras].filter((field) => field.value !== "");
}

/** Link do WhatsApp para um telefone brasileiro digitado no totem. */
export function whatsappLink(phone: string | null): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  const international = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${international}`;
}

export function toEntry(raw: RawSubmission): InboxEntry {
  const fields = fieldsOf(raw);
  const name = asText(raw.data.nome);
  const phone = asText(raw.data.telefone) || null;
  const longText = raw.schema?.fields.find((field) => field.type === "textarea");
  const preview = longText ? asText(raw.data[longText.name]) || null : null;
  return {
    id: raw.id,
    kind: raw.kind,
    moduleTitle: raw.moduleTitle,
    target: raw.itemTitle ?? raw.lifeGroupName,
    name: name || (raw.isAnonymous ? "Anônimo" : (fields[0]?.value ?? "Sem nome")),
    phone,
    preview,
    status: raw.status,
    enrollmentStatus: raw.enrollmentStatus,
    receivedAt: raw.receivedAt,
  };
}

export function toDetail(raw: RawSubmission, history: HistoryEvent[]): InboxDetail {
  const entry = toEntry(raw);
  return {
    ...entry,
    fields: fieldsOf(raw).map(({ label, value }) => ({ label, value })),
    whatsapp: whatsappLink(entry.phone),
    clientCreatedAt: raw.clientCreatedAt,
    consentAt: raw.consentAt,
    history,
  };
}

/** Texto de um evento do histórico, para a linha do tempo. */
export function describeEvent(event: HistoryEvent): string {
  const payload = event.payload;
  if (event.type === "note") return asText(payload.text);
  if (event.type === "status_changed") {
    if (payload.field === "enrollment") {
      const to = ENROLLMENT_LABEL[payload.to as EnrollmentStatus] ?? asText(payload.to);
      return `Inscrição: ${to}`;
    }
    const to = STATUS_LABEL[payload.to as SubmissionStatus] ?? asText(payload.to);
    return `Situação: ${to}`;
  }
  if (event.type === "notified") return "Aviso enviado";
  return "Responsável alterado";
}

// ---------------------------------------------------------------- exportação

const csvCell = (value: string) => (/[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/**
 * Planilha CSV (separador ";" e BOM, como o Excel em português abre direto).
 * As colunas do formulário são a união dos campos de todos os envios exportados.
 */
export function buildCsv(rows: RawSubmission[], formatDate: (date: Date) => string): string {
  const columns: { name: string; label: string }[] = [];
  for (const row of rows) {
    for (const field of fieldsOf(row)) {
      if (!columns.some((column) => column.name === field.name)) columns.push({ name: field.name, label: field.label });
    }
  }
  const header = ["Recebido em", "Tipo", "Módulo", "Evento / grupo", "Situação", "Inscrição", ...columns.map((column) => column.label)];
  const lines = rows.map((row) => {
    const values = new Map(fieldsOf(row).map((field) => [field.name, field.value]));
    return [
      formatDate(row.receivedAt),
      KIND_LABEL[row.kind],
      row.moduleTitle,
      row.itemTitle ?? row.lifeGroupName ?? "",
      STATUS_LABEL[row.status],
      row.enrollmentStatus ? ENROLLMENT_LABEL[row.enrollmentStatus] : "",
      ...columns.map((column) => values.get(column.name) ?? ""),
    ];
  });
  return "﻿" + [header, ...lines].map((line) => line.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

const isStatusFilter = (value: string): value is StatusFilter => STATUS_FILTERS.some((option) => option.value === value);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lê o filtro da URL (?situacao=&modulo=&item=&busca=), ignorando valores inválidos. */
export function parseInboxFilter(params: Record<string, string | string[] | undefined>): InboxFilter {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const status = one("situacao");
  const moduleId = one("modulo");
  const itemId = one("item");
  const search = one("busca").slice(0, 80);
  return {
    status: isStatusFilter(status) ? status : "open",
    moduleId: UUID.test(moduleId) ? moduleId : null,
    itemId: UUID.test(itemId) ? itemId : null,
    search: search || null,
  };
}

/** Filtro → query string (para links e exportação). */
export function inboxFilterQuery(filter: InboxFilter, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  if (filter.status !== "open") params.set("situacao", filter.status);
  if (filter.moduleId) params.set("modulo", filter.moduleId);
  if (filter.itemId) params.set("item", filter.itemId);
  if (filter.search) params.set("busca", filter.search);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const query = params.toString();
  return query ? `?${query}` : "";
}
