import { and, asc, count, desc, eq, inArray, sql, type SQL } from "drizzle-orm";

import type { RunInContext, Transaction } from "@/db/context";
import { pgErrorCode } from "@/db/errors";
import { items, lifeGroups, memberModulePermissions, submissionEvents, submissions, tenantModules, users } from "@/db/schema";
import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { EnrollmentStatus, HistoryEvent, InboxFilter, InboxSource, RawSubmission, SubmissionStatus } from "../domain/inbox";
import type { InboxRepository } from "../domain/ports";

/** SQLSTATE do trigger de vagas (migration 0008). */
const SPOTS_FULL = "TI001";

/** Tipos de módulo que recebem envios do totem. */
const SOURCE_TYPES = ["form", "enrollable", "directory"] as const;

const rawColumns = {
  id: submissions.id,
  kind: submissions.kind,
  moduleId: submissions.tenantModuleId,
  moduleTitle: tenantModules.title,
  itemTitle: items.title,
  lifeGroupName: lifeGroups.name,
  data: submissions.data,
  schema: sql<RawSubmission["schema"]>`coalesce(${items.formSchema}, ${tenantModules.formSchema})`,
  isAnonymous: submissions.isAnonymous,
  status: submissions.status,
  enrollmentStatus: submissions.enrollmentStatus,
  receivedAt: submissions.receivedAt,
  clientCreatedAt: submissions.clientCreatedAt,
  consentAt: submissions.consentAt,
};

function filterWhere(scope: ChurchScope, filter: InboxFilter, restrictTo: string[] | null): SQL {
  const conditions: SQL[] = [eq(submissions.tenantId, scope.tenantId)];
  if (restrictTo) conditions.push(restrictTo.length > 0 ? inArray(submissions.tenantModuleId, restrictTo) : sql`false`);
  if (filter.status === "open") conditions.push(inArray(submissions.status, ["new", "in_progress"]));
  else if (filter.status !== "all") conditions.push(eq(submissions.status, filter.status));
  if (filter.moduleId) conditions.push(eq(submissions.tenantModuleId, filter.moduleId));
  if (filter.itemId) conditions.push(eq(submissions.itemId, filter.itemId));
  const search = filter.search?.trim();
  if (search) {
    const digits = search.replace(/\D/g, "");
    const byName = sql`${submissions.data}->>'nome' ilike ${`%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`}`;
    conditions.push(
      digits.length >= 3
        ? sql`(${byName} or regexp_replace(coalesce(${submissions.data}->>'telefone', ''), '\\D', '', 'g') like ${`%${digits}%`})`
        : byName,
    );
  }
  return and(...conditions)!;
}

export class DrizzleInboxRepository implements InboxRepository {
  constructor(private readonly run: RunInContext) {}

  listSources(scope: ChurchScope, onlyPermitted: boolean): Promise<InboxSource[]> {
    return this.run(scope, async (tx) => {
      const base = tx
        .select({ id: tenantModules.id, title: tenantModules.title, moduleType: tenantModules.moduleType })
        .from(tenantModules)
        .$dynamic();
      const conditions = [eq(tenantModules.tenantId, scope.tenantId), inArray(tenantModules.moduleType, [...SOURCE_TYPES])];
      const modules = onlyPermitted
        ? await base
            .innerJoin(
              memberModulePermissions,
              and(
                eq(memberModulePermissions.tenantId, tenantModules.tenantId),
                eq(memberModulePermissions.tenantModuleId, tenantModules.id),
                eq(memberModulePermissions.userId, scope.userId),
                eq(memberModulePermissions.canViewInbox, true),
              ),
            )
            .where(and(...conditions))
            .orderBy(asc(tenantModules.position))
        : await base.where(and(...conditions)).orderBy(asc(tenantModules.position));
      if (modules.length === 0) return [];
      const ids = modules.map((module) => module.id);

      const [newCounts, itemRows] = await Promise.all([
        tx
          .select({ moduleId: submissions.tenantModuleId, total: count() })
          .from(submissions)
          .where(and(eq(submissions.tenantId, scope.tenantId), eq(submissions.status, "new"), inArray(submissions.tenantModuleId, ids)))
          .groupBy(submissions.tenantModuleId),
        tx
          .select({ id: items.id, title: items.title, moduleId: items.tenantModuleId })
          .from(items)
          .where(and(eq(items.tenantId, scope.tenantId), inArray(items.tenantModuleId, ids)))
          .orderBy(desc(items.startsAt), asc(items.title)),
      ]);
      const newBy = new Map(newCounts.map((row) => [row.moduleId, row.total]));
      return modules.map((module) => ({
        id: module.id,
        title: module.title,
        newCount: newBy.get(module.id) ?? 0,
        items: itemRows.filter((item) => item.moduleId === module.id).map(({ id, title }) => ({ id, title })),
      }));
    });
  }

  list(scope: ChurchScope, filter: InboxFilter, restrictTo: string[] | null, limit: number, offset: number) {
    return this.run(scope, async (tx) => {
      const where = filterWhere(scope, filter, restrictTo);
      const [rows, [{ total }]] = await Promise.all([
        this.selectRaw(tx).where(where).orderBy(desc(submissions.receivedAt)).limit(limit).offset(offset),
        tx.select({ total: count() }).from(submissions).where(where),
      ]);
      return { rows: rows as RawSubmission[], total };
    });
  }

  get(scope: ChurchScope, id: string) {
    return this.run(scope, async (tx) => {
      const [row] = await this.selectRaw(tx)
        .where(and(eq(submissions.tenantId, scope.tenantId), eq(submissions.id, id)))
        .limit(1);
      if (!row) return null;
      const history: HistoryEvent[] = await tx
        .select({
          type: submissionEvents.type,
          payload: submissionEvents.payload,
          userName: users.name,
          createdAt: submissionEvents.createdAt,
        })
        .from(submissionEvents)
        .leftJoin(users, eq(users.id, submissionEvents.userId))
        .where(and(eq(submissionEvents.tenantId, scope.tenantId), eq(submissionEvents.submissionId, id)))
        .orderBy(desc(submissionEvents.createdAt));
      return { submission: row as RawSubmission, history };
    });
  }

  setStatus(scope: ChurchScope, id: string, status: SubmissionStatus): Promise<boolean> {
    return this.run(scope, async (tx) => {
      const current = await this.current(tx, scope, id);
      if (!current) return false;
      if (current.status === status) return true;
      await tx
        .update(submissions)
        .set({ status })
        .where(and(eq(submissions.tenantId, scope.tenantId), eq(submissions.id, id)));
      await this.log(tx, scope, id, "status_changed", { field: "status", from: current.status, to: status });
      return true;
    });
  }

  async setEnrollmentStatus(scope: ChurchScope, id: string, status: EnrollmentStatus) {
    try {
      return await this.run(scope, async (tx) => {
        const current = await this.current(tx, scope, id);
        if (!current) return "not_found" as const;
        if (current.kind !== "enrollment" || !current.enrollmentStatus) return "not_enrollment" as const;
        if (current.enrollmentStatus === status) return "ok" as const;
        await tx
          .update(submissions)
          .set({ enrollmentStatus: status })
          .where(and(eq(submissions.tenantId, scope.tenantId), eq(submissions.id, id)));
        await this.log(tx, scope, id, "status_changed", { field: "enrollment", from: current.enrollmentStatus, to: status });
        return "ok" as const;
      });
    } catch (error) {
      if (pgErrorCode(error) === SPOTS_FULL) return "full" as const;
      throw error;
    }
  }

  addNote(scope: ChurchScope, id: string, text: string): Promise<boolean> {
    return this.run(scope, async (tx) => {
      if (!(await this.current(tx, scope, id))) return false;
      await this.log(tx, scope, id, "note", { text });
      return true;
    });
  }

  private selectRaw(tx: Transaction) {
    return tx
      .select(rawColumns)
      .from(submissions)
      .innerJoin(
        tenantModules,
        and(eq(tenantModules.tenantId, submissions.tenantId), eq(tenantModules.id, submissions.tenantModuleId)),
      )
      .leftJoin(items, and(eq(items.tenantId, submissions.tenantId), eq(items.id, submissions.itemId)))
      .leftJoin(lifeGroups, and(eq(lifeGroups.tenantId, submissions.tenantId), eq(lifeGroups.id, submissions.lifeGroupId)))
      .$dynamic();
  }

  /** Estado atual (a RLS devolve nada se a pessoa não pode ver esta mensagem). */
  private async current(tx: Transaction, scope: ChurchScope, id: string) {
    const [row] = await tx
      .select({ status: submissions.status, kind: submissions.kind, enrollmentStatus: submissions.enrollmentStatus })
      .from(submissions)
      .where(and(eq(submissions.tenantId, scope.tenantId), eq(submissions.id, id)))
      .limit(1);
    return row ?? null;
  }

  private async log(tx: Transaction, scope: ChurchScope, submissionId: string, type: HistoryEvent["type"], payload: Record<string, unknown>) {
    await tx.insert(submissionEvents).values({ tenantId: scope.tenantId, submissionId, userId: scope.userId, type, payload });
  }
}
