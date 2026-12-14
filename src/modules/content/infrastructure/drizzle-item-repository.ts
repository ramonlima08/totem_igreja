import { and, asc, count, eq, inArray, max, sql } from "drizzle-orm";

import type { RunInContext, Transaction } from "@/db/context";
import { PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from "@/db/errors";
import { itemSessions, items, media, submissions, tenantModules } from "@/db/schema";
import { isEventTheme } from "@/shared/kernel/event-themes";

import type { ItemDetail, ItemSession, ItemStatus, ItemSummary, ItemWrite } from "../domain/item";
import type { ContentModule, ItemRepository } from "../domain/ports";
import type { ContentScope } from "../domain/scope";

const POSITION_STEP = 10;

/** "19:30:00" → "19:30" */
const hhmm = (time: string | null) => (time ? time.slice(0, 5) : null);

const themeOf = (extra: Record<string, unknown>) => (isEventTheme(extra.theme) ? extra.theme : "ocean");

const moduleColumns = { id: tenantModules.id, slug: tenantModules.slug, title: tenantModules.title };

export class DrizzleItemRepository implements ItemRepository {
  constructor(
    private readonly run: RunInContext,
    private readonly mediaUrl: (storageKey: string) => string,
  ) {}

  listModules(scope: ContentScope): Promise<ContentModule[]> {
    return this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, scope.tenantId), eq(tenantModules.moduleType, "enrollable")))
        .orderBy(asc(tenantModules.position)),
    );
  }

  async findModule(scope: ContentScope, moduleSlug: string): Promise<ContentModule | null> {
    const [row] = await this.run(scope, (tx) =>
      tx
        .select(moduleColumns)
        .from(tenantModules)
        .where(
          and(
            eq(tenantModules.tenantId, scope.tenantId),
            eq(tenantModules.moduleType, "enrollable"),
            eq(tenantModules.slug, moduleSlug),
          ),
        )
        .limit(1),
    );
    return row ?? null;
  }

  list(scope: ContentScope, moduleId: string, withEnrollments: boolean): Promise<ItemSummary[]> {
    return this.run(scope, async (tx) => {
      const rows = await tx
        .select()
        .from(items)
        .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId)))
        .orderBy(asc(items.position), asc(items.startsAt));
      if (rows.length === 0) return [];
      const ids = rows.map((row) => row.id);

      const sessionCounts = await tx
        .select({ itemId: itemSessions.itemId, total: count() })
        .from(itemSessions)
        .where(and(eq(itemSessions.tenantId, scope.tenantId), inArray(itemSessions.itemId, ids)))
        .groupBy(itemSessions.itemId);
      const enrolledCounts = withEnrollments
        ? await tx
            .select({ itemId: submissions.itemId, total: count() })
            .from(submissions)
            .where(
              and(
                eq(submissions.tenantId, scope.tenantId),
                inArray(submissions.itemId, ids),
                eq(submissions.enrollmentStatus, "confirmed"),
              ),
            )
            .groupBy(submissions.itemId)
        : [];
      const sessionsBy = new Map(sessionCounts.map((row) => [row.itemId, row.total]));
      const enrolledBy = new Map(enrolledCounts.map((row) => [row.itemId, row.total]));

      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        summary: row.summary,
        location: row.location,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        status: row.status,
        enrollmentOpen: row.enrollmentOpen,
        enrollmentUntil: row.enrollmentUntil,
        capacity: row.capacity,
        showInStandby: row.showInStandby,
        theme: themeOf(row.extra),
        sessionCount: sessionsBy.get(row.id) ?? 0,
        enrolled: withEnrollments ? (enrolledBy.get(row.id) ?? 0) : null,
      }));
    });
  }

  get(scope: ContentScope, moduleId: string, id: string): Promise<ItemDetail | null> {
    return this.run(scope, async (tx) => {
      const [row] = await tx
        .select()
        .from(items)
        .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId), eq(items.id, id)))
        .limit(1);
      if (!row) return null;
      const [cover] = row.coverMediaId
        ? await tx
            .select({ id: media.id, storageKey: media.storageKey })
            .from(media)
            .where(and(eq(media.tenantId, scope.tenantId), eq(media.id, row.coverMediaId)))
            .limit(1)
        : [];
      const sessions = await tx
        .select()
        .from(itemSessions)
        .where(and(eq(itemSessions.tenantId, scope.tenantId), eq(itemSessions.itemId, id)))
        .orderBy(asc(itemSessions.startsOn), asc(itemSessions.weekday), asc(itemSessions.startTime));
      return {
        id: row.id,
        title: row.title,
        summary: row.summary,
        description: row.description,
        location: row.location,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        enrollmentOpen: row.enrollmentOpen,
        enrollmentUntil: row.enrollmentUntil,
        capacity: row.capacity,
        showInStandby: row.showInStandby,
        theme: themeOf(row.extra),
        coverMediaId: row.coverMediaId,
        cover: cover ? { id: cover.id, url: this.mediaUrl(cover.storageKey) } : null,
        status: row.status,
        sessions: sessions.map((session) => ({
          weekday: session.weekday,
          startsOn: session.startsOn,
          startTime: hhmm(session.startTime)!,
          endTime: hhmm(session.endTime),
          room: session.room,
        })),
      };
    });
  }

  create(scope: ContentScope, moduleId: string, input: ItemWrite): Promise<string> {
    return this.run(scope, async (tx) => {
      const [{ last }] = await tx
        .select({ last: max(items.position) })
        .from(items)
        .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId)));
      const { sessions, theme, ...fields } = input;
      const [row] = await tx
        .insert(items)
        .values({
          ...fields,
          tenantId: scope.tenantId,
          tenantModuleId: moduleId,
          extra: { theme },
          position: (last ?? 0) + POSITION_STEP,
        })
        .returning({ id: items.id });
      await this.replaceSessions(tx, scope, row.id, sessions);
      return row.id;
    });
  }

  update(scope: ContentScope, moduleId: string, id: string, input: ItemWrite): Promise<boolean> {
    return this.run(scope, async (tx) => {
      const { sessions, theme, ...fields } = input;
      const rows = await tx
        .update(items)
        // Mantém as outras chaves de extra (só o tema é editado aqui).
        .set({ ...fields, extra: sql`${items.extra} || ${JSON.stringify({ theme })}::jsonb` })
        .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId), eq(items.id, id)))
        .returning({ id: items.id });
      if (rows.length === 0) return false;
      await this.replaceSessions(tx, scope, id, sessions);
      return true;
    });
  }

  async setStatus(scope: ContentScope, moduleId: string, id: string, status: ItemStatus): Promise<boolean> {
    const rows = await this.run(scope, (tx) =>
      tx
        .update(items)
        .set({ status })
        .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId), eq(items.id, id)))
        .returning({ id: items.id }),
    );
    return rows.length > 0;
  }

  async remove(scope: ContentScope, moduleId: string, id: string): Promise<"removed" | "not_found" | "has_enrollments"> {
    try {
      const rows = await this.run(scope, (tx) =>
        tx
          .delete(items)
          .where(and(eq(items.tenantId, scope.tenantId), eq(items.tenantModuleId, moduleId), eq(items.id, id)))
          .returning({ id: items.id }),
      );
      return rows.length > 0 ? "removed" : "not_found";
    } catch (error) {
      if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) return "has_enrollments";
      throw error;
    }
  }

  private async replaceSessions(tx: Transaction, scope: ContentScope, itemId: string, sessions: ItemSession[]) {
    await tx.delete(itemSessions).where(and(eq(itemSessions.tenantId, scope.tenantId), eq(itemSessions.itemId, itemId)));
    if (sessions.length === 0) return;
    await tx.insert(itemSessions).values(sessions.map((session) => ({ ...session, tenantId: scope.tenantId, itemId })));
  }
}
