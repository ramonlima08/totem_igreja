// Grava o conteúdo do totem de uma igreja a partir de um objeto de dados (scripts/data/*).
// Apaga e recria o conteúdo e os envios da igreja a cada execução.
import { and, eq } from "drizzle-orm";

import type { Transaction } from "@/db/context";
import {
  itemSessions,
  items,
  lifeGroups,
  neighborhoods,
  pageSections,
  people,
  pixKeys,
  qrLinks,
  schedules,
  submissions,
  tenantModules,
  testimonies,
} from "@/db/schema";
import type { EventTheme } from "@/modules/kiosk/domain/snapshot";
import { DEFAULT_MODULES } from "@/modules/tenancy/domain/default-modules";

import type { SeedDb } from "./seed-base";

export type SectionSeed = {
  kind: "text" | "values" | "quote" | "contact";
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
};
export type LeaderSeed = { name: string; roleTitle: string; bio?: string };
/** weekday: 0 = domingo … 6 = sábado; horários "HH:MM". */
export type ServiceSeed = { title: string; weekday: number; start: string; end?: string; description?: string; location?: string };
export type ItemSeed = {
  title: string;
  summary: string;
  description?: string;
  startsAt?: Date;
  endsAt?: Date;
  location?: string;
  /** Presente = inscrições abertas. capacity = vagas limitadas. */
  enrollment?: { until?: Date; capacity?: number };
  standby?: boolean;
  theme: EventTheme;
  sessions?: { weekday: number; start: string; room?: string }[];
};
export type LifeGroupSeed = { name: string; neighborhood: string; weekday: number; start: string; audience?: string; host?: string };
export type PixSeed = {
  label: string;
  keyType: "cpf" | "cnpj" | "email" | "phone" | "random";
  key: string;
  receiverName: string;
  receiverCity: string;
  description?: string;
};

export type ChurchContent = {
  about: SectionSeed[];
  contact: SectionSeed[];
  leaders: LeaderSeed[];
  services: ServiceSeed[];
  events: ItemSeed[];
  baptism: ItemSeed[];
  ministries: ItemSeed[];
  courses: ItemSeed[];
  lifeGroups: { city: string; groups: LifeGroupSeed[] };
  testimonies: { title: string; person: string; body: string }[];
  social: { kind: "instagram" | "youtube" | "facebook" | "whatsapp" | "site"; label: string; url: string }[];
  pix: PixSeed[];
};

/** Data relativa a hoje (para os eventos de demonstração estarem sempre "em breve"). */
export function daysFromNow(days: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

/** Próxima ocorrência do dia da semana (0 = domingo), pulando weeksAhead semanas. Nunca hoje. */
export function nextWeekday(weekday: number, hour: number, minute = 0, weeksAhead = 0): Date {
  const date = new Date();
  const days = ((weekday - date.getDay() + 7) % 7 || 7) + weeksAhead * 7;
  return daysFromNow(days, hour, minute);
}

export async function seedChurchContent(db: SeedDb, tenantId: string, content: ChurchContent) {
  await db.withPlatform(async (tx) => {
    await clearContent(tx, tenantId);
    await syncModules(tx, tenantId, content);
    const moduleId = await moduleIds(tx, tenantId);

    await insertSections(tx, tenantId, moduleId("nossa-igreja"), content.about);
    await insertSections(tx, tenantId, moduleId("fale-conosco"), content.contact);
    if (content.leaders.length) {
      await tx.insert(people).values(
        content.leaders.map((leader, index) => ({ tenantId, tenantModuleId: moduleId("lideranca"), ...leader, position: (index + 1) * 10 })),
      );
    }
    if (content.services.length) {
      await tx.insert(schedules).values(
        content.services.map((service, index) => ({
          tenantId, tenantModuleId: moduleId("cultos"), title: service.title, weekday: service.weekday,
          startTime: service.start, endTime: service.end ?? null, description: service.description ?? null,
          location: service.location ?? null, position: (index + 1) * 10,
        })),
      );
    }
    await insertItems(tx, tenantId, moduleId("eventos"), content.events);
    await insertItems(tx, tenantId, moduleId("batismo"), content.baptism);
    await insertItems(tx, tenantId, moduleId("ministerios"), content.ministries);
    await insertItems(tx, tenantId, moduleId("escola-da-palavra"), content.courses);
    await insertLifeGroups(tx, tenantId, moduleId("grupos-de-vida"), content.lifeGroups);
    if (content.testimonies.length) {
      await tx.insert(testimonies).values(
        content.testimonies.map((story, index) => ({
          tenantId, tenantModuleId: moduleId("testemunhos"), title: story.title, personName: story.person, body: story.body,
          kind: "text" as const, status: "published" as const, consentSignedAt: new Date(), position: (index + 1) * 10,
        })),
      );
    }
    if (content.social.length) {
      await tx.insert(qrLinks).values(
        content.social.map((link, index) => ({
          tenantId, tenantModuleId: moduleId("redes-sociais"), kind: link.kind, label: link.label, value: link.url, position: (index + 1) * 10,
        })),
      );
    }
    if (content.pix.length) {
      await tx.insert(pixKeys).values(
        content.pix.map((pix, index) => ({
          tenantId, tenantModuleId: moduleId("dizimos-e-ofertas"), label: pix.label, keyType: pix.keyType, keyValue: pix.key,
          receiverName: pix.receiverName, receiverCity: pix.receiverCity, description: pix.description ?? null, position: (index + 1) * 10,
        })),
      );
    }
  });
}

async function clearContent(tx: Transaction, tenantId: string) {
  const tables = [submissions, itemSessions, items, pageSections, people, schedules, lifeGroups, neighborhoods, testimonies, qrLinks, pixKeys];
  for (const table of tables) {
    await tx.delete(table).where(eq(table.tenantId, tenantId));
  }
}

/** Configuração padrão de cada módulo e menu só com o que tem conteúdo (formulários ficam sempre). */
async function syncModules(tx: Transaction, tenantId: string, content: ChurchContent) {
  const hasContent: Record<string, boolean> = {
    "nossa-igreja": content.about.length > 0,
    lideranca: content.leaders.length > 0,
    cultos: content.services.length > 0,
    eventos: content.events.length > 0,
    "grupos-de-vida": content.lifeGroups.groups.length > 0,
    ministerios: content.ministries.length > 0,
    batismo: content.baptism.length > 0,
    "escola-da-palavra": content.courses.length > 0,
    "dizimos-e-ofertas": content.pix.length > 0,
    testemunhos: content.testimonies.length > 0,
    "fale-conosco": content.contact.length > 0,
    "redes-sociais": content.social.length > 0,
  };
  for (const defaultModule of DEFAULT_MODULES) {
    await tx
      .update(tenantModules)
      .set({ config: defaultModule.config ?? {}, enabled: hasContent[defaultModule.slug] ?? true })
      .where(and(eq(tenantModules.tenantId, tenantId), eq(tenantModules.slug, defaultModule.slug)));
  }
}

async function moduleIds(tx: Transaction, tenantId: string) {
  const rows = await tx
    .select({ id: tenantModules.id, slug: tenantModules.slug })
    .from(tenantModules)
    .where(eq(tenantModules.tenantId, tenantId));
  const bySlug = new Map(rows.map((row) => [row.slug, row.id]));
  return (slug: string) => {
    const id = bySlug.get(slug);
    if (!id) throw new Error(`Módulo "${slug}" não encontrado na igreja.`);
    return id;
  };
}

async function insertSections(tx: Transaction, tenantId: string, tenantModuleId: string, sections: SectionSeed[]) {
  if (!sections.length) return;
  await tx.insert(pageSections).values(
    sections.map((section, index) => ({
      tenantId, tenantModuleId, position: (index + 1) * 10, status: "published" as const,
      kind: section.kind, title: section.title ?? null, body: section.body ?? null, data: section.data ?? {},
    })),
  );
}

async function insertItems(tx: Transaction, tenantId: string, tenantModuleId: string, seeds: ItemSeed[]) {
  for (const [index, seed] of seeds.entries()) {
    const [item] = await tx
      .insert(items)
      .values({
        tenantId, tenantModuleId, status: "published", position: (index + 1) * 10,
        title: seed.title, summary: seed.summary, description: seed.description ?? null,
        startsAt: seed.startsAt ?? null, endsAt: seed.endsAt ?? null, location: seed.location ?? null,
        enrollmentOpen: Boolean(seed.enrollment), enrollmentUntil: seed.enrollment?.until ?? null,
        capacity: seed.enrollment?.capacity ?? null, showInStandby: seed.standby ?? false,
        extra: { theme: seed.theme },
      })
      .returning({ id: items.id });
    if (seed.sessions?.length) {
      await tx.insert(itemSessions).values(
        seed.sessions.map((session) => ({ tenantId, itemId: item.id, weekday: session.weekday, startTime: session.start, room: session.room ?? null })),
      );
    }
  }
}

async function insertLifeGroups(tx: Transaction, tenantId: string, tenantModuleId: string, { city, groups }: ChurchContent["lifeGroups"]) {
  if (!groups.length) return;
  const names = [...new Set(groups.map((group) => group.neighborhood))];
  const rows = await tx
    .insert(neighborhoods)
    .values(names.map((name) => ({ tenantId, name, city })))
    .returning({ id: neighborhoods.id, name: neighborhoods.name });
  const hood = new Map(rows.map((row) => [row.name, row.id]));
  await tx.insert(lifeGroups).values(
    groups.map((group, index) => ({
      tenantId, tenantModuleId, name: group.name, neighborhoodId: hood.get(group.neighborhood), weekday: group.weekday,
      startTime: group.start, audience: group.audience ?? null, hostName: group.host ?? null,
      address: `${group.neighborhood}, ${city}`, position: (index + 1) * 10,
    })),
  );
}
