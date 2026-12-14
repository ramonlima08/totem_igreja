// Grava o conteúdo do totem de uma igreja a partir de um objeto de dados (scripts/data/*).
// Apaga e recria o conteúdo e os envios da igreja a cada execução.
import { and, eq } from "drizzle-orm";

import type { Transaction } from "@/db/context";
import {
  itemSessions,
  items,
  kioskSettings,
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
import type { KioskOrientation } from "@/shared/kernel/kiosk-orientation";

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
  /** Formato da tela do totem. No modo completar só grava se a igreja ainda não escolheu. */
  orientation?: KioskOrientation;
  /** Título/subtítulo próprios da igreja para módulos do menu padrão (chave = slug do módulo). */
  moduleTitles?: Partial<Record<string, { title?: string; subtitle?: string }>>;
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

/**
 * Grava o conteúdo do totem.
 * - "replace": apaga e recria tudo (conteúdo e envios) a partir dos dados.
 * - "fill-missing": não apaga nada; só preenche os módulos que ainda estão vazios no banco.
 */
export async function seedChurchContent(
  db: SeedDb,
  tenantId: string,
  content: ChurchContent,
  { mode = "replace" }: { mode?: "replace" | "fill-missing" } = {},
) {
  await db.withPlatform(async (tx) => {
    if (mode === "replace") await clearContent(tx, tenantId);
    const moduleId = await moduleIds(tx, tenantId);
    const filled: string[] = [];

    for (const seeder of moduleSeeders(content)) {
      const id = moduleId(seeder.slug);
      if (!seeder.hasData) continue;
      if (mode === "fill-missing" && !(await seeder.isEmpty(tx, id))) continue;
      await seeder.insert(tx, tenantId, id);
      filled.push(seeder.slug);
    }

    await syncModules(tx, tenantId, content, moduleId);
    if (content.orientation) await seedOrientation(tx, tenantId, content.orientation, mode);
    if (mode === "fill-missing") {
      console.log(filled.length ? `Módulos preenchidos: ${filled.join(", ")}` : "Nenhum módulo vazio para preencher.");
    }
  });
}

type ModuleSeeder = {
  slug: string;
  hasData: boolean;
  isEmpty: (tx: Transaction, moduleId: string) => Promise<boolean>;
  insert: (tx: Transaction, tenantId: string, moduleId: string) => Promise<void>;
};

/** Um "semeador" por módulo de conteúdo: sabe se há dados, se o módulo está vazio e como inserir. */
function moduleSeeders(content: ChurchContent): ModuleSeeder[] {
  const emptyIn =
    (table: typeof pageSections | typeof people | typeof schedules | typeof items | typeof lifeGroups | typeof testimonies | typeof qrLinks | typeof pixKeys) =>
    async (tx: Transaction, moduleId: string) =>
      (await tx.select({ id: table.id }).from(table).where(eq(table.tenantModuleId, moduleId)).limit(1)).length === 0;

  return [
    { slug: "nossa-igreja", hasData: content.about.length > 0, isEmpty: emptyIn(pageSections), insert: (tx, t, m) => insertSections(tx, t, m, content.about) },
    { slug: "fale-conosco", hasData: content.contact.length > 0, isEmpty: emptyIn(pageSections), insert: (tx, t, m) => insertSections(tx, t, m, content.contact) },
    {
      slug: "lideranca", hasData: content.leaders.length > 0, isEmpty: emptyIn(people),
      insert: async (tx, tenantId, tenantModuleId) => {
        await tx.insert(people).values(content.leaders.map((leader, index) => ({ tenantId, tenantModuleId, ...leader, position: (index + 1) * 10 })));
      },
    },
    {
      slug: "cultos", hasData: content.services.length > 0, isEmpty: emptyIn(schedules),
      insert: async (tx, tenantId, tenantModuleId) => {
        await tx.insert(schedules).values(
          content.services.map((service, index) => ({
            tenantId, tenantModuleId, title: service.title, weekday: service.weekday,
            startTime: service.start, endTime: service.end ?? null, description: service.description ?? null,
            location: service.location ?? null, position: (index + 1) * 10,
          })),
        );
      },
    },
    { slug: "eventos", hasData: content.events.length > 0, isEmpty: emptyIn(items), insert: (tx, t, m) => insertItems(tx, t, m, content.events) },
    { slug: "batismo", hasData: content.baptism.length > 0, isEmpty: emptyIn(items), insert: (tx, t, m) => insertItems(tx, t, m, content.baptism) },
    { slug: "ministerios", hasData: content.ministries.length > 0, isEmpty: emptyIn(items), insert: (tx, t, m) => insertItems(tx, t, m, content.ministries) },
    { slug: "escola-da-palavra", hasData: content.courses.length > 0, isEmpty: emptyIn(items), insert: (tx, t, m) => insertItems(tx, t, m, content.courses) },
    {
      slug: "grupos-de-vida", hasData: content.lifeGroups.groups.length > 0, isEmpty: emptyIn(lifeGroups),
      insert: (tx, t, m) => insertLifeGroups(tx, t, m, content.lifeGroups),
    },
    {
      slug: "testemunhos", hasData: content.testimonies.length > 0, isEmpty: emptyIn(testimonies),
      insert: async (tx, tenantId, tenantModuleId) => {
        await tx.insert(testimonies).values(
          content.testimonies.map((story, index) => ({
            tenantId, tenantModuleId, title: story.title, personName: story.person, body: story.body,
            kind: "text" as const, status: "published" as const, consentSignedAt: new Date(), position: (index + 1) * 10,
          })),
        );
      },
    },
    {
      slug: "redes-sociais", hasData: content.social.length > 0, isEmpty: emptyIn(qrLinks),
      insert: async (tx, tenantId, tenantModuleId) => {
        await tx.insert(qrLinks).values(
          content.social.map((link, index) => ({ tenantId, tenantModuleId, kind: link.kind, label: link.label, value: link.url, position: (index + 1) * 10 })),
        );
      },
    },
    {
      slug: "dizimos-e-ofertas", hasData: content.pix.length > 0, isEmpty: emptyIn(pixKeys),
      insert: async (tx, tenantId, tenantModuleId) => {
        await tx.insert(pixKeys).values(
          content.pix.map((pix, index) => ({
            tenantId, tenantModuleId, label: pix.label, keyType: pix.keyType, keyValue: pix.key,
            receiverName: pix.receiverName, receiverCity: pix.receiverCity, description: pix.description ?? null, position: (index + 1) * 10,
          })),
        );
      },
    },
  ];
}

/** Completar não desfaz a escolha feita depois no painel; substituir grava o valor do arquivo. */
async function seedOrientation(tx: Transaction, tenantId: string, orientation: KioskOrientation, mode: "replace" | "fill-missing") {
  const insert = tx.insert(kioskSettings).values({ tenantId, orientation });
  if (mode === "fill-missing") await insert.onConflictDoNothing();
  else await insert.onConflictDoUpdate({ target: kioskSettings.tenantId, set: { orientation } });
}

async function clearContent(tx: Transaction, tenantId: string) {
  const tables = [submissions, itemSessions, items, pageSections, people, schedules, lifeGroups, neighborhoods, testimonies, qrLinks, pixKeys];
  for (const table of tables) {
    await tx.delete(table).where(eq(table.tenantId, tenantId));
  }
}

/**
 * Configuração padrão de cada módulo, títulos próprios da igreja e menu só com o que tem
 * conteúdo no banco (formulários ficam sempre).
 */
async function syncModules(tx: Transaction, tenantId: string, content: ChurchContent, moduleId: (slug: string) => string) {
  const seeders = new Map(moduleSeeders(content).map((seeder) => [seeder.slug, seeder]));
  for (const defaultModule of DEFAULT_MODULES) {
    const seeder = seeders.get(defaultModule.slug);
    const enabled = seeder ? !(await seeder.isEmpty(tx, moduleId(defaultModule.slug))) : true;
    const titles = content.moduleTitles?.[defaultModule.slug];
    await tx
      .update(tenantModules)
      .set({
        config: defaultModule.config ?? {},
        enabled,
        ...(titles?.title ? { title: titles.title } : {}),
        ...(titles?.subtitle ? { subtitle: titles.subtitle } : {}),
      })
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
  await tx
    .insert(neighborhoods)
    .values(names.map((name) => ({ tenantId, name, city })))
    .onConflictDoNothing({ target: [neighborhoods.tenantId, neighborhoods.city, neighborhoods.name] });
  const rows = await tx
    .select({ id: neighborhoods.id, name: neighborhoods.name })
    .from(neighborhoods)
    .where(and(eq(neighborhoods.tenantId, tenantId), eq(neighborhoods.city, city)));
  const hood = new Map(rows.map((row) => [row.name, row.id]));
  await tx.insert(lifeGroups).values(
    groups.map((group, index) => ({
      tenantId, tenantModuleId, name: group.name, neighborhoodId: hood.get(group.neighborhood), weekday: group.weekday,
      startTime: group.start, audience: group.audience ?? null, hostName: group.host ?? null,
      address: `${group.neighborhood}, ${city}`, position: (index + 1) * 10,
    })),
  );
}
