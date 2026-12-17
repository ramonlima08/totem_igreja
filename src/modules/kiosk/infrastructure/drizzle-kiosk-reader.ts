import { and, asc, eq, gt, gte, inArray, isNull, lte, or, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import type { RunInContext, Transaction } from "@/db/context";
import {
  itemSessions,
  items,
  kioskSettings,
  lifeGroups,
  media,
  neighborhoods,
  pageSections,
  people,
  pixKeys,
  qrLinks,
  schedules,
  standbySlides,
  tenantModules,
  tenants,
  testimonies,
} from "@/db/schema";
import { isEventTheme } from "@/shared/kernel/event-themes";
import { DEFAULT_KIOSK_ORIENTATION } from "@/shared/kernel/kiosk-orientation";
import { qrKindOf } from "@/shared/kernel/qr-kinds";

import type { KioskReader, KioskTenant, RawModule, RawSnapshot, SubmissionTarget } from "../domain/ports";
import type { KioskImage, KioskItem } from "../domain/snapshot";
import type { SubmissionKind } from "../domain/submission";


/** "19:30:00" → "19:30" */
const hhmm = (time: string | null) => (time ? time.slice(0, 5) : null);
const iso = (date: Date | null) => (date ? date.toISOString() : null);

/** Publicado e dentro da janela de exibição. */
function isLive(
  columns: { status: AnyPgColumn; publishFrom: AnyPgColumn; publishUntil: AnyPgColumn },
  now: Date,
): SQL {
  return and(
    eq(columns.status, "published"),
    or(isNull(columns.publishFrom), lte(columns.publishFrom, now)),
    or(isNull(columns.publishUntil), gt(columns.publishUntil, now)),
  ) as SQL;
}

/** Colunas da imagem num JOIN com media. */
const imageColumns = { imageKey: media.storageKey, imageWidth: media.width, imageHeight: media.height };

function groupBy<T, K>(rows: T[], key: (row: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const list = map.get(key(row));
    if (list) list.push(row);
    else map.set(key(row), [row]);
  }
  return map;
}

export class DrizzleKioskReader implements KioskReader {
  constructor(
    private readonly run: RunInContext,
    private readonly mediaUrl: (storageKey: string) => string,
  ) {}

  findTenantBySlug(slug: string): Promise<KioskTenant | null> {
    // O totem ainda não sabe a igreja: busca em modo plataforma só por slug ativo.
    return this.run({ platform: true }, async (tx) => {
      const [tenant] = await tx
        .select({
          id: tenants.id,
          slug: tenants.slug,
          name: tenants.name,
          timezone: tenants.timezone,
          contentVersion: tenants.contentVersion,
        })
        .from(tenants)
        .where(and(eq(tenants.slug, slug), eq(tenants.status, "active")))
        .limit(1);
      return tenant ?? null;
    });
  }

  loadContent(tenant: KioskTenant, now: Date): Promise<RawSnapshot> {
    return this.run({ tenantId: tenant.id }, async (tx) => {
      const modules = await tx
        .select()
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, tenant.id), eq(tenantModules.enabled, true)))
        .orderBy(asc(tenantModules.position));

      const content = await this.loadModuleContent(tx, tenant.id, now);
      const [settings] = await tx
        .select({ orientation: kioskSettings.orientation })
        .from(kioskSettings)
        .where(eq(kioskSettings.tenantId, tenant.id))
        .limit(1);
      const artRows = await tx
        .select({ id: standbySlides.id, title: standbySlides.title, durationS: standbySlides.durationS, ...imageColumns })
        .from(standbySlides)
        .innerJoin(media, and(eq(media.tenantId, standbySlides.tenantId), eq(media.id, standbySlides.mediaId)))
        .where(
          and(
            eq(standbySlides.tenantId, tenant.id),
            eq(standbySlides.active, true),
            or(isNull(standbySlides.publishFrom), lte(standbySlides.publishFrom, now)),
            or(isNull(standbySlides.publishUntil), gt(standbySlides.publishUntil, now)),
          ),
        )
        .orderBy(asc(standbySlides.position));

      const rawModules: RawModule[] = modules.map((module) => {
        const base = {
          id: module.id,
          slug: module.slug,
          title: module.title,
          subtitle: module.subtitle,
          icon: module.icon,
          formSchema: module.formSchema,
          submissionKind: (module.config.submissionKind as SubmissionKind | undefined) ?? null,
        };
        const of = <T>(map: Map<string, T[]>) => map.get(module.id) ?? [];
        switch (module.moduleType) {
          case "page":
            return { ...base, type: "page", sections: of(content.sections) };
          case "people":
            return { ...base, type: "people", people: of(content.people) };
          case "schedule":
            return { ...base, type: "schedule", services: of(content.services) };
          case "enrollable":
            return { ...base, type: "enrollable", items: of(content.items) };
          case "directory":
            return { ...base, type: "directory", groups: of(content.groups) };
          case "qrcodes": {
            // Cada módulo mostra só a sua variante: Pix (dízimos) ou links (redes sociais).
            const qrKind = qrKindOf(module);
            return {
              ...base,
              type: "qrcodes",
              qrKind,
              links: qrKind === "links" ? of(content.links) : [],
              pix: qrKind === "pix" ? of(content.pix) : [],
            };
          }
          case "media":
            return { ...base, type: "media", testimonies: of(content.testimonies) };
          case "form":
            return { ...base, type: "form" };
        }
      });

      return {
        tenant: {
          id: tenant.id,
          slug: tenant.slug,
          name: tenant.name,
          timezone: tenant.timezone,
          orientation: settings?.orientation ?? DEFAULT_KIOSK_ORIENTATION,
        },
        standby: artRows.map((row) => ({ id: row.id, title: row.title, durationS: row.durationS, image: this.image(row)! })),
        contentVersion: tenant.contentVersion,
        modules: rawModules,
      };
    });
  }

  private async loadModuleContent(tx: Transaction, tenantId: string, now: Date) {
    const sectionRows = await tx
      .select()
      .from(pageSections)
      .where(and(eq(pageSections.tenantId, tenantId), isLive(pageSections, now)))
      .orderBy(asc(pageSections.position));

    const peopleRows = await tx
      .select({
        id: people.id,
        tenantModuleId: people.tenantModuleId,
        name: people.name,
        roleTitle: people.roleTitle,
        bio: people.bio,
        photoKey: media.storageKey,
      })
      .from(people)
      .leftJoin(media, and(eq(media.tenantId, people.tenantId), eq(media.id, people.photoMediaId)))
      .where(and(eq(people.tenantId, tenantId), eq(people.active, true)))
      .orderBy(asc(people.position));

    const serviceRows = await tx
      .select({ service: schedules, ...imageColumns })
      .from(schedules)
      .leftJoin(media, and(eq(media.tenantId, schedules.tenantId), eq(media.id, schedules.coverMediaId)))
      .where(and(eq(schedules.tenantId, tenantId), eq(schedules.active, true)))
      .orderBy(asc(schedules.weekday), asc(schedules.startTime));

    // Itens sem data ou que ainda não terminaram.
    const itemRows = await tx
      .select({ item: items, ...imageColumns })
      .from(items)
      .leftJoin(media, and(eq(media.tenantId, items.tenantId), eq(media.id, items.coverMediaId)))
      .where(
        and(
          eq(items.tenantId, tenantId),
          isLive(items, now),
          or(
            and(isNull(items.startsAt), isNull(items.endsAt)),
            gte(items.endsAt, now),
            and(isNull(items.endsAt), gte(items.startsAt, now)),
          ),
        ),
      )
      .orderBy(asc(items.position));

    const sessionRows = itemRows.length
      ? await tx
          .select()
          .from(itemSessions)
          .where(and(eq(itemSessions.tenantId, tenantId), inArray(itemSessions.itemId, itemRows.map((row) => row.item.id))))
          .orderBy(asc(itemSessions.weekday), asc(itemSessions.startTime))
      : [];
    const sessionsByItem = groupBy(sessionRows, (session) => session.itemId);

    const groupRows = await tx
      .select({ group: lifeGroups, neighborhood: neighborhoods.name })
      .from(lifeGroups)
      .leftJoin(
        neighborhoods,
        and(eq(neighborhoods.tenantId, lifeGroups.tenantId), eq(neighborhoods.id, lifeGroups.neighborhoodId)),
      )
      .where(and(eq(lifeGroups.tenantId, tenantId), eq(lifeGroups.active, true)))
      .orderBy(asc(lifeGroups.position));

    const testimonyRows = await tx
      .select()
      .from(testimonies)
      .where(and(eq(testimonies.tenantId, tenantId), isLive(testimonies, now)))
      .orderBy(asc(testimonies.position));

    const linkRows = await tx
      .select()
      .from(qrLinks)
      .where(and(eq(qrLinks.tenantId, tenantId), eq(qrLinks.active, true)))
      .orderBy(asc(qrLinks.position));

    const pixRows = await tx
      .select()
      .from(pixKeys)
      .where(and(eq(pixKeys.tenantId, tenantId), eq(pixKeys.active, true)))
      .orderBy(asc(pixKeys.position));

    const byModule = <T extends { tenantModuleId: string }, R>(rows: T[], map: (row: T) => R) => {
      const grouped = new Map<string, R[]>();
      for (const [moduleId, list] of groupBy(rows, (row) => row.tenantModuleId)) grouped.set(moduleId, list.map(map));
      return grouped;
    };

    return {
      sections: byModule(sectionRows, (row) => ({ kind: row.kind, title: row.title, body: row.body, data: row.data })),
      people: byModule(peopleRows, (row) => ({
        id: row.id,
        name: row.name,
        roleTitle: row.roleTitle,
        bio: row.bio,
        photoUrl: row.photoKey ? this.mediaUrl(row.photoKey) : null,
      })),
      services: byModule(
        serviceRows.map(({ service, ...image }) => ({ ...service, cover: this.image(image) })),
        (row) => ({
          id: row.id,
          title: row.title,
          weekday: row.weekday,
          startTime: hhmm(row.startTime)!,
          endTime: hhmm(row.endTime),
          location: row.location,
          description: row.description,
          cover: row.cover,
        }),
      ),
      items: byModule(
        itemRows.map(({ item, ...image }) => ({ ...item, cover: this.image(image) })),
        (row): KioskItem => ({
          id: row.id,
          title: row.title,
          summary: row.summary,
          description: row.description,
          startsAt: iso(row.startsAt),
          endsAt: iso(row.endsAt),
          location: row.location,
          enrollmentOpen: row.enrollmentOpen && (!row.enrollmentUntil || row.enrollmentUntil > now),
          enrollmentUntil: iso(row.enrollmentUntil),
          limitedSpots: row.capacity !== null,
          formSchema: row.formSchema,
          showInStandby: row.showInStandby,
          theme: isEventTheme(row.extra.theme) ? row.extra.theme : "ocean",
          cover: row.cover,
          sessions: (sessionsByItem.get(row.id) ?? []).map((session) => ({
            weekday: session.weekday,
            startsOn: session.startsOn,
            startTime: hhmm(session.startTime)!,
            room: session.room,
          })),
        }),
      ),
      groups: byModule(
        groupRows.map((row) => ({ ...row.group, neighborhood: row.neighborhood })),
        (row) => ({
          id: row.id,
          name: row.name,
          neighborhood: row.neighborhood,
          address: row.address,
          weekday: row.weekday,
          startTime: hhmm(row.startTime)!,
          audience: row.audience,
          hostName: row.hostName,
        }),
      ),
      testimonies: byModule(testimonyRows, (row) => ({ id: row.id, title: row.title, personName: row.personName, body: row.body })),
      links: byModule(linkRows, (row) => ({ id: row.id, label: row.label, kind: row.kind, value: row.value })),
      pix: byModule(pixRows, (row) => ({
        id: row.id,
        label: row.label,
        description: row.description,
        keyType: row.keyType,
        keyValue: row.keyValue,
        receiverName: row.receiverName,
        receiverCity: row.receiverCity,
      })),
    };
  }

  /** Imagem de um LEFT JOIN com media; null quando não há. */
  private image(row: { imageKey: string | null; imageWidth: number | null; imageHeight: number | null }): KioskImage | null {
    if (!row.imageKey) return null;
    return { url: this.mediaUrl(row.imageKey), width: row.imageWidth ?? 0, height: row.imageHeight ?? 0 };
  }

  findSubmissionTarget(tenantId: string, moduleId: string, itemId?: string): Promise<SubmissionTarget | null> {
    return this.run({ tenantId }, async (tx) => {
      const [module] = await tx
        .select({ moduleType: tenantModules.moduleType, config: tenantModules.config, formSchema: tenantModules.formSchema })
        .from(tenantModules)
        .where(and(eq(tenantModules.tenantId, tenantId), eq(tenantModules.id, moduleId), eq(tenantModules.enabled, true)))
        .limit(1);
      if (!module) return null;

      let itemFormSchema = null;
      if (itemId) {
        const [item] = await tx
          .select({ formSchema: items.formSchema })
          .from(items)
          .where(and(eq(items.tenantId, tenantId), eq(items.id, itemId), eq(items.tenantModuleId, moduleId)))
          .limit(1);
        if (!item) return null;
        itemFormSchema = item.formSchema;
      }

      return {
        moduleType: module.moduleType,
        submissionKind: (module.config.submissionKind as SubmissionKind | undefined) ?? null,
        formSchema: module.formSchema,
        itemFormSchema,
      };
    });
  }
}
