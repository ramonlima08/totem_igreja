import type { ChurchAccess } from "@/shared/kernel/church-access";
import { scopeOf } from "@/shared/kernel/church-scope";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { InboxErrors } from "../domain/errors";
import {
  buildCsv,
  EXPORT_LIMIT,
  NOTE_MAX,
  PAGE_SIZE,
  toDetail,
  toEntry,
  type EnrollmentStatus,
  type InboxDetail,
  type InboxEntry,
  type InboxFilter,
  type InboxSource,
  type SubmissionStatus,
} from "../domain/inbox";
import type { InboxRepository } from "../domain/ports";

type Deps = { inbox: InboxRepository };

/** Módulos que a pessoa pode ver: null = todos (responsável, administradores, plataforma). */
async function allowedModules(inbox: InboxRepository, access: ChurchAccess): Promise<string[] | null> {
  if (access.role !== "editor") return null;
  return (await inbox.listSources(scopeOf(access), true)).map((source) => source.id);
}

/** A mensagem existe e é de um módulo que a pessoa pode ver? */
async function canSee(inbox: InboxRepository, access: ChurchAccess, id: string): Promise<boolean> {
  const found = await inbox.get(scopeOf(access), id);
  if (!found) return false;
  const allowed = await allowedModules(inbox, access);
  return allowed === null || allowed.includes(found.submission.moduleId);
}

export type InboxPage = { sources: InboxSource[]; entries: InboxEntry[]; total: number; page: number; pages: number };

/** Lista da caixa de entrada com filtros e paginação. */
export function makeListInbox({ inbox }: Deps) {
  return async function listInbox(access: ChurchAccess, filter: InboxFilter, page: number): Promise<InboxPage> {
    const scope = scopeOf(access);
    const current = Math.max(1, Math.floor(page) || 1);
    const sources = await inbox.listSources(scope, access.role === "editor");
    const restrictTo = access.role === "editor" ? sources.map((source) => source.id) : null;
    const { rows, total } = await inbox.list(scope, filter, restrictTo, PAGE_SIZE, (current - 1) * PAGE_SIZE);
    return { sources, entries: rows.map(toEntry), total, page: current, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  };
}

export function makeGetInboxEntry({ inbox }: Deps) {
  return async function getInboxEntry(access: ChurchAccess, id: string): Promise<InboxDetail | null> {
    const found = await inbox.get(scopeOf(access), id);
    if (!found) return null;
    const allowed = await allowedModules(inbox, access);
    if (allowed && !allowed.includes(found.submission.moduleId)) return null;
    return toDetail(found.submission, found.history);
  };
}

export function makeSetSubmissionStatus({ inbox }: Deps) {
  return async function setSubmissionStatus(access: ChurchAccess, id: string, status: SubmissionStatus): Promise<Result<void, DomainError>> {
    if (!(await canSee(inbox, access, id))) return err(InboxErrors.notFound());
    return (await inbox.setStatus(scopeOf(access), id, status)) ? ok(undefined) : err(InboxErrors.notFound());
  };
}

export function makeSetEnrollmentStatus({ inbox }: Deps) {
  return async function setEnrollmentStatus(
    access: ChurchAccess,
    id: string,
    status: EnrollmentStatus,
  ): Promise<Result<void, DomainError>> {
    if (!(await canSee(inbox, access, id))) return err(InboxErrors.notFound());
    const outcome = await inbox.setEnrollmentStatus(scopeOf(access), id, status);
    if (outcome === "not_found") return err(InboxErrors.notFound());
    if (outcome === "not_enrollment") return err(InboxErrors.notEnrollment());
    if (outcome === "full") return err(InboxErrors.full());
    return ok(undefined);
  };
}

export function makeAddInboxNote({ inbox }: Deps) {
  return async function addInboxNote(access: ChurchAccess, id: string, text: string): Promise<Result<void, DomainError>> {
    const note = text.trim();
    if (!note) return err(InboxErrors.noteRequired());
    if (note.length > NOTE_MAX) return err(InboxErrors.noteTooLong(NOTE_MAX));
    if (!(await canSee(inbox, access, id))) return err(InboxErrors.notFound());
    return (await inbox.addNote(scopeOf(access), id, note)) ? ok(undefined) : err(InboxErrors.notFound());
  };
}

/** Planilha CSV com o que o filtro mostra (até EXPORT_LIMIT linhas), datas no fuso da igreja. */
export function makeExportInbox({ inbox }: Deps) {
  return async function exportInbox(access: ChurchAccess, filter: InboxFilter): Promise<string> {
    const { rows } = await inbox.list(scopeOf(access), filter, await allowedModules(inbox, access), EXPORT_LIMIT, 0);
    const format = new Intl.DateTimeFormat("pt-BR", {
      timeZone: access.tenant.timezone,
      dateStyle: "short",
      timeStyle: "short",
    });
    return buildCsv(rows, (date) => format.format(date));
  };
}

/** Quantas mensagens novas a pessoa tem para ver (menu e visão geral). */
export function makeCountNewInbox({ inbox }: Deps) {
  return async function countNewInbox(access: ChurchAccess): Promise<number> {
    const sources = await inbox.listSources(scopeOf(access), access.role === "editor");
    return sources.reduce((sum, source) => sum + source.newCount, 0);
  };
}
