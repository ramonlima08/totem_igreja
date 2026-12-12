// Conteúdo de demonstração da Igreja One (cultos, eventos, liderança…).
// Apaga e recria o conteúdo e os envios da Igreja One a cada execução.
// Datas são relativas a hoje, para os eventos estarem sempre "em breve".
//   npm run db:seed:demo   (depois de npm run db:seed)
import { config } from "dotenv";
import { and, eq } from "drizzle-orm";
import { Pool } from "pg";

import { createDb } from "@/db/client";
import { createDbContext, type Transaction } from "@/db/context";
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
  tenants,
  testimonies,
} from "@/db/schema";
import { DEFAULT_MODULES } from "@/modules/tenancy/domain/default-modules";

config({ path: [".env.local", ".env"], quiet: true });

const TENANT_SLUG = "igreja-one";

function daysFromNow(days: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed de demonstração não roda em produção.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não definida no .env.local ou .env.");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const { withPlatform } = createDbContext(createDb(pool));

  try {
    await withPlatform(async (tx) => {
      const [tenant] = await tx.select({ id: tenants.id }).from(tenants).where(eq(tenants.slug, TENANT_SLUG));
      if (!tenant) throw new Error("Igreja One não encontrada. Rode antes: npm run db:seed");

      await clearContent(tx, tenant.id);
      await syncModuleConfig(tx, tenant.id);
      const moduleId = await moduleIds(tx, tenant.id);
      await seedPages(tx, tenant.id, moduleId);
      await seedPeople(tx, tenant.id, moduleId("lideranca"));
      await seedSchedules(tx, tenant.id, moduleId("cultos"));
      await seedItems(tx, tenant.id, moduleId);
      await seedLifeGroups(tx, tenant.id, moduleId("grupos-de-vida"));
      await seedTestimonies(tx, tenant.id, moduleId("testemunhos"));
      await seedQrCodes(tx, tenant.id, moduleId);
    });
    console.log("Conteúdo de demonstração da Igreja One criado.");
    console.log("Totem: http://localhost:3000/totem/igreja-one");
  } finally {
    await pool.end();
  }
}

async function clearContent(tx: Transaction, tenantId: string) {
  const tables = [submissions, itemSessions, items, pageSections, people, schedules, lifeGroups, neighborhoods, testimonies, qrLinks, pixKeys];
  for (const table of tables) {
    await tx.delete(table).where(eq(table.tenantId, tenantId));
  }
}

/** Igrejas criadas antes do campo config recebem a configuração do menu padrão. */
async function syncModuleConfig(tx: Transaction, tenantId: string) {
  for (const defaultModule of DEFAULT_MODULES) {
    if (!defaultModule.config) continue;
    await tx
      .update(tenantModules)
      .set({ config: defaultModule.config })
      .where(and(eq(tenantModules.tenantId, tenantId), eq(tenantModules.slug, defaultModule.slug)));
  }
}

async function moduleIds(tx: Transaction, tenantId: string) {
  const rows = await tx
    .select({ id: tenantModules.id, slug: tenantModules.slug })
    .from(tenantModules)
    .where(and(eq(tenantModules.tenantId, tenantId), eq(tenantModules.enabled, true)));
  const bySlug = new Map(rows.map((row) => [row.slug, row.id]));
  return (slug: string) => {
    const id = bySlug.get(slug);
    if (!id) throw new Error(`Módulo "${slug}" não encontrado na Igreja One.`);
    return id;
  };
}

async function seedPages(tx: Transaction, tenantId: string, moduleId: (slug: string) => string) {
  const about = moduleId("nossa-igreja");
  const contact = moduleId("fale-conosco");
  await tx.insert(pageSections).values([
    {
      tenantId, tenantModuleId: about, position: 10, status: "published", kind: "text",
      title: "Quem somos",
      body: "Somos uma família de fé que ama a Deus e as pessoas. Há mais de 20 anos servimos nossa cidade com a Palavra, o louvor e o cuidado de uns pelos outros. Aqui você é recebido como parte da família.",
    },
    {
      tenantId, tenantModuleId: about, position: 20, status: "published", kind: "values",
      title: "Nossos valores",
      data: {
        items: [
          { title: "Amor a Deus", text: "Adoração sincera em tudo o que fazemos." },
          { title: "Família", text: "Lares fortes e firmados na Palavra." },
          { title: "Comunhão", text: "Ninguém caminha sozinho por aqui." },
          { title: "Missões", text: "Levar esperança à cidade e às nações." },
        ],
      },
    },
    {
      tenantId, tenantModuleId: about, position: 30, status: "published", kind: "quote",
      title: "Mateus 18:20",
      body: "Porque onde estiverem dois ou três reunidos em meu nome, aí estou eu no meio deles.",
    },
    {
      tenantId, tenantModuleId: about, position: 40, status: "published", kind: "text",
      title: "Nossa visão",
      body: "Ser uma igreja relevante, que forma discípulos, fortalece famílias e transforma a comunidade ao seu redor pelo amor de Cristo.",
    },
    {
      tenantId, tenantModuleId: contact, position: 10, status: "published", kind: "contact",
      title: "Venha nos visitar",
      body: "A secretaria atende de terça a sábado, das 9h às 17h.",
      data: {
        address: "Rua da Esperança, 100 — Campo Grande, Rio de Janeiro/RJ",
        phone: "(21) 0000-0000",
        whatsapp: "(21) 90000-0000",
        email: "contato@igrejaone.com.br",
      },
    },
  ]);
}

async function seedPeople(tx: Transaction, tenantId: string, tenantModuleId: string) {
  const leaders = [
    ["Pr. Ricardo Moreira", "Pastor presidente", "Casado com a Pra. Helena, lidera a igreja há 15 anos com foco em ensino e famílias."],
    ["Pra. Helena Moreira", "Pastora", "Coordena o ministério de mulheres e o aconselhamento pastoral."],
    ["Pr. André Santos", "Pastor de jovens", "Apaixonado por ver a nova geração firmada em Cristo."],
    ["Ev. Marcos Lima", "Ministério de louvor", "Lidera músicos e cantores nos cultos e eventos."],
    ["Miss. Juliana Costa", "Ministério infantil", "Cuida das crianças com criatividade e muito amor."],
    ["Dc. Paulo Ribeiro", "Diaconia e ação social", "Organiza a recepção e os projetos de ajuda à comunidade."],
  ];
  await tx.insert(people).values(
    leaders.map(([name, roleTitle, bio], index) => ({ tenantId, tenantModuleId, name, roleTitle, bio, position: (index + 1) * 10 })),
  );
}

async function seedSchedules(tx: Transaction, tenantId: string, tenantModuleId: string) {
  const services: [string, number, string, string | null, string][] = [
    ["Escola Bíblica Dominical", 0, "09:00", "10:30", "Classes para todas as idades"],
    ["Culto da Família", 0, "18:00", "20:00", "Louvor, Palavra e Santa Ceia no 1º domingo"],
    ["Culto de Ensino", 3, "19:30", "21:00", "Estudo da Palavra no meio da semana"],
    ["Culto de Oração", 5, "20:00", "21:30", "Intercessão e clamor pela cidade"],
    ["Culto de Jovens", 6, "19:00", "21:30", "Juventude One: louvor, Palavra e comunhão"],
  ];
  await tx.insert(schedules).values(
    services.map(([title, weekday, startTime, endTime, description], index) => ({
      tenantId, tenantModuleId, title, weekday, startTime, endTime, description,
      location: "Templo principal", position: (index + 1) * 10,
    })),
  );
}

async function seedItems(tx: Transaction, tenantId: string, moduleId: (slug: string) => string) {
  const published = { status: "published" as const };

  await tx.insert(items).values([
    {
      tenantId, tenantModuleId: moduleId("eventos"), ...published, position: 10,
      title: "Culto de Santa Ceia", summary: "Um momento especial de comunhão com toda a igreja.",
      description: "Venha participar da Ceia do Senhor com sua família. Traga um amigo!",
      startsAt: daysFromNow(3, 18), location: "Templo principal",
      showInStandby: true, extra: { theme: "gold" },
    },
    {
      tenantId, tenantModuleId: moduleId("eventos"), ...published, position: 20,
      title: "Conferência Geração Eleita", summary: "Três noites de louvor e Palavra para a juventude.",
      description: "Preletores convidados, bandas e muita comunhão. Inscrição gratuita, vagas limitadas.",
      startsAt: daysFromNow(10, 19, 30), endsAt: daysFromNow(12, 22), location: "Templo principal",
      enrollmentOpen: true, enrollmentUntil: daysFromNow(9, 23), capacity: 300,
      showInStandby: true, extra: { theme: "sunset" },
    },
    {
      tenantId, tenantModuleId: moduleId("eventos"), ...published, position: 30,
      title: "Encontro de Casais", summary: "Uma noite para fortalecer o seu casamento.",
      description: "Jantar especial, palestra e dinâmicas para casais. Vagas limitadas.",
      startsAt: daysFromNow(17, 19, 30), location: "Salão de festas",
      enrollmentOpen: true, enrollmentUntil: daysFromNow(15, 23), capacity: 40,
      showInStandby: true, extra: { theme: "rose" },
    },
    {
      tenantId, tenantModuleId: moduleId("eventos"), ...published, position: 40,
      title: "Retiro Espiritual", summary: "Quatro dias de descanso e presença de Deus.",
      description: "Hospedagem, alimentação e programação completa no sítio da igreja.",
      startsAt: daysFromNow(45, 8), endsAt: daysFromNow(48, 16), location: "Sítio Monte Sião",
      enrollmentOpen: true, enrollmentUntil: daysFromNow(40, 23), capacity: 120,
      extra: { theme: "forest" },
    },
    {
      tenantId, tenantModuleId: moduleId("batismo"), ...published, position: 10,
      title: "Batismo nas águas", summary: "Declare publicamente a sua fé em Jesus.",
      description: "Pré-requisito: participar das duas aulas de preparação aos sábados. Leve roupa branca e toalha.",
      startsAt: daysFromNow(24, 9), location: "Templo principal",
      enrollmentOpen: true, enrollmentUntil: daysFromNow(20, 23), capacity: 30,
      showInStandby: true, extra: { theme: "ocean" },
    },
  ]);

  const ministries = [
    ["Louvor", "Cante ou toque nos cultos e eventos.", "sunset"],
    ["Kids", "Ensine a Palavra às crianças de forma criativa.", "gold"],
    ["Mídia e comunicação", "Fotos, vídeos, transmissão e redes sociais.", "ocean"],
    ["Recepção", "Seja o primeiro sorriso de quem chega.", "rose"],
    ["Intercessão", "Ore pelas pessoas e pelos pedidos da igreja.", "forest"],
    ["Ação social", "Sirva a comunidade com amor e cuidado.", "ocean"],
  ];
  await tx.insert(items).values(
    ministries.map(([title, summary, theme], index) => ({
      tenantId, tenantModuleId: moduleId("ministerios"), ...published, position: (index + 1) * 10,
      title, summary, enrollmentOpen: true, extra: { theme },
    })),
  );

  const courses = await tx
    .insert(items)
    .values([
      ["Fundamentos da Fé", "Para novos convertidos: os primeiros passos na caminhada cristã.", "ocean"],
      ["Família segundo Deus", "Princípios bíblicos para casamento e criação de filhos.", "rose"],
      ["Escola de Líderes", "Formação para quem deseja servir liderando pessoas.", "gold"],
    ].map(([title, summary, theme], index) => ({
      tenantId, tenantModuleId: moduleId("escola-da-palavra"), ...published, position: (index + 1) * 10,
      title, summary, startsAt: daysFromNow(14 + index * 7, 19, 30),
      enrollmentOpen: true, capacity: 35, extra: { theme },
    })))
    .returning({ id: items.id, title: items.title });

  const sessionsByCourse: Record<string, [number, string, string][]> = {
    "Fundamentos da Fé": [[2, "19:30", "Sala 1"]],
    "Família segundo Deus": [[4, "20:00", "Sala 2"]],
    "Escola de Líderes": [[6, "09:00", "Auditório"]],
  };
  for (const course of courses) {
    await tx.insert(itemSessions).values(
      sessionsByCourse[course.title].map(([weekday, startTime, room]) => ({ tenantId, itemId: course.id, weekday, startTime, room })),
    );
  }
}

async function seedLifeGroups(tx: Transaction, tenantId: string, tenantModuleId: string) {
  const names = ["Campo Grande", "Bangu", "Realengo", "Santa Cruz", "Guaratiba"];
  const rows = await tx
    .insert(neighborhoods)
    .values(names.map((name) => ({ tenantId, name, city: "Rio de Janeiro" })))
    .returning({ id: neighborhoods.id, name: neighborhoods.name });
  const hood = new Map(rows.map((row) => [row.name, row.id]));

  const groups: [string, string, number, string, string, string][] = [
    ["GV Recomeço", "Campo Grande", 2, "20:00", "Famílias", "Casa da Ir. Márcia"],
    ["GV Juventude One", "Campo Grande", 5, "19:30", "Jovens", "Casa do Lucas e da Bia"],
    ["GV Mulheres de Fé", "Bangu", 3, "15:00", "Mulheres", "Casa da Ir. Rosa"],
    ["GV Casais Firmes", "Bangu", 4, "20:00", "Casais", "Casa do Rafael e da Ana"],
    ["GV Luz do Mundo", "Realengo", 2, "19:30", "Famílias", "Casa do Ir. Jorge"],
    ["GV Homens de Valor", "Realengo", 4, "20:00", "Homens", "Casa do Dc. Paulo"],
    ["GV Esperança", "Santa Cruz", 3, "19:30", "Famílias", "Casa da Ir. Lúcia"],
    ["GV Nova Geração", "Guaratiba", 6, "17:00", "Adolescentes", "Casa da Miss. Juliana"],
  ];
  await tx.insert(lifeGroups).values(
    groups.map(([name, neighborhood, weekday, startTime, audience, hostName], index) => ({
      tenantId, tenantModuleId, name, neighborhoodId: hood.get(neighborhood), weekday, startTime, audience, hostName,
      address: `${neighborhood}, Rio de Janeiro`, position: (index + 1) * 10,
    })),
  );
}

async function seedTestimonies(tx: Transaction, tenantId: string, tenantModuleId: string) {
  const stories = [
    ["Minha família foi restaurada", "Cláudia e Roberto", "Estávamos a ponto de nos separar. No Encontro de Casais entendemos o que Deus queria para nós. Hoje nosso lar é outro."],
    ["Encontrei um propósito", "Thiago, 19 anos", "Cheguei na igreja pelo convite de um amigo do Grupo de Vida. Lá descobri que Deus tinha um plano para minha vida."],
    ["Deus proveu no tempo certo", "Dona Fátima", "Fiquei desempregada e a igreja orou comigo toda semana. Em dois meses fui contratada. Toda honra a Deus!"],
  ];
  await tx.insert(testimonies).values(
    stories.map(([title, personName, body], index) => ({
      tenantId, tenantModuleId, title, personName, body, kind: "text" as const,
      status: "published" as const, consentSignedAt: new Date(), position: (index + 1) * 10,
    })),
  );
}

async function seedQrCodes(tx: Transaction, tenantId: string, moduleId: (slug: string) => string) {
  const social = moduleId("redes-sociais");
  // Links genéricos: troque pelos perfis reais da igreja antes de usar de verdade.
  await tx.insert(qrLinks).values([
    { tenantId, tenantModuleId: social, kind: "instagram", label: "Instagram", value: "https://www.instagram.com/", position: 10 },
    { tenantId, tenantModuleId: social, kind: "youtube", label: "YouTube", value: "https://www.youtube.com/", position: 20 },
    { tenantId, tenantModuleId: social, kind: "whatsapp", label: "WhatsApp", value: "https://wa.me/", position: 30 },
    { tenantId, tenantModuleId: social, kind: "site", label: "Site", value: "https://example.com/", position: 40 },
  ]);

  // Chaves de DEMONSTRAÇÃO (domínio example.com não recebe Pix): troque pela chave real da igreja.
  const giving = moduleId("dizimos-e-ofertas");
  await tx.insert(pixKeys).values([
    {
      tenantId, tenantModuleId: giving, label: "Dízimos e ofertas", keyType: "email", keyValue: "dizimos@example.com",
      receiverName: "IGREJA ONE", receiverCity: "RIO DE JANEIRO", description: "Contribua com a obra de Deus", position: 10,
    },
    {
      tenantId, tenantModuleId: giving, label: "Missões", keyType: "email", keyValue: "missoes@example.com",
      receiverName: "IGREJA ONE", receiverCity: "RIO DE JANEIRO", description: "Ajude a levar o Evangelho", position: 20,
    },
  ]);
}

main().catch((error) => {
  console.error("Falha no seed de demonstração:", error instanceof Error ? error.message : error);
  process.exit(1);
});
