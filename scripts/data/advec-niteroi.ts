// ADVEC Niterói: conteúdo para a demonstração do totem.
//
// ┌──────────────────────────────────────────────────────────────────────────────┐
// │  PREENCHA / CONFIRA O BLOCO "NITEROI" ANTES DE RODAR NO BANCO DA VERCEL.       │
// │  O que vem do site oficial (advec.org) está marcado como [site]. O resto é     │
// │  ilustrativo para a demonstração e deve ser ajustado com os dados reais.       │
// │  Módulo sem conteúdo (lista vazia) fica fora do menu do totem.                │
// └──────────────────────────────────────────────────────────────────────────────┘
import { nextWeekday, type ChurchContent, type LeaderSeed, type LifeGroupSeed, type PixSeed, type ServiceSeed } from "../lib/seed-content";

const NITEROI = {
  /** Ex.: "Rua X, 123 — Icaraí, Niterói/RJ". Vazio: o módulo "Fale conosco" fica oculto. */
  endereco: "",
  telefone: "",
  whatsapp: "",
  email: "",
  /** Ex.: "Secretaria: segunda a sexta, das 9h às 18h." */
  atendimento: "",
  /** Nome do templo/local exibido nos cultos e eventos. */
  local: "Templo ADVEC Niterói",

  /** Pastores e líderes locais (aparecem depois do pastor presidente). Ex.: { name: "Pr. Fulano", roleTitle: "Pastor local" } */
  pastores: [] as LeaderSeed[],

  /**
   * CONFIRMAR: horários copiados da sede (advec.org, "Nossos cultos"), não de Niterói.
   * weekday: 0 = domingo, 1 = segunda … 6 = sábado.
   */
  cultos: [
    { title: "Escola da Palavra (EDP)", weekday: 0, start: "09:00", end: "10:00", description: "Estudo bíblico para todas as idades" },
    { title: "Culto de Celebração", weekday: 0, start: "18:30", end: "20:30", description: "Louvor e Palavra com toda a família" },
    { title: "Culto de Ensino", weekday: 3, start: "19:00", end: "21:00", description: "Estudo da Palavra no meio da semana" },
    { title: "Culto de Oração", weekday: 5, start: "19:00", end: "21:00", description: "Intercessão e clamor" },
    { title: "Culto Connect", weekday: 6, start: "19:00", end: "21:30", description: "Culto da juventude" },
  ] as Omit<ServiceSeed, "location">[],

  /** Chave Pix REAL da igreja (receiverName até 25 letras, sem acento). Vazio: "Dízimos e ofertas" fica oculto. */
  pix: [] as PixSeed[],
  // Exemplo: { label: "Dízimos e ofertas", keyType: "cnpj", key: "00000000000000", receiverName: "ADVEC NITEROI", receiverCity: "NITEROI" },

  /** Instagram próprio da igreja local, se houver (ex.: "https://www.instagram.com/advecniteroi"). */
  instagramLocal: "",

  /**
   * Grupos de Vida Vitoriosa — ILUSTRATIVOS: troque pelos grupos reais (nome, bairro, dia, horário,
   * público e anfitrião). host é opcional (ex.: "Casa da Ir. Maria"). weekday: 0 = domingo … 6 = sábado.
   */
  gruposDeVida: [
    { name: "GVV Icaraí", neighborhood: "Icaraí", weekday: 2, start: "20:00", audience: "Famílias" },
    { name: "GVV Santa Rosa", neighborhood: "Santa Rosa", weekday: 3, start: "20:00", audience: "Casais" },
    { name: "GVV Centro", neighborhood: "Centro", weekday: 4, start: "19:30", audience: "Famílias" },
    { name: "GVV Fonseca", neighborhood: "Fonseca", weekday: 2, start: "19:30", audience: "Famílias" },
    { name: "GVV Connect Ingá", neighborhood: "Ingá", weekday: 5, start: "19:30", audience: "Jovens" },
    { name: "GVV Vitoriosas São Francisco", neighborhood: "São Francisco", weekday: 3, start: "15:00", audience: "Mulheres" },
    { name: "GVV Homens Vencedores Barreto", neighborhood: "Barreto", weekday: 4, start: "20:00", audience: "Homens" },
    { name: "GVV Pendotiba", neighborhood: "Pendotiba", weekday: 2, start: "20:00", audience: "Famílias" },
    { name: "GVV Interligados Piratininga", neighborhood: "Piratininga", weekday: 6, start: "17:00", audience: "Adolescentes" },
    { name: "GVV Itaipu", neighborhood: "Itaipu", weekday: 4, start: "19:30", audience: "Casais" },
  ] as LifeGroupSeed[],
};

const contactData = Object.fromEntries(
  Object.entries({ address: NITEROI.endereco, phone: NITEROI.telefone, whatsapp: NITEROI.whatsapp, email: NITEROI.email }).filter(([, value]) => value),
);

export const ADVEC_NITEROI: ChurchContent = {
  // Totem da ADVEC Niterói fica deitado.
  orientation: "landscape",
  moduleTitles: {
    "grupos-de-vida": { title: "Grupos de Vida Vitoriosa", subtitle: "Encontre um perto de você" },
  },
  about: [
    {
      kind: "text", title: "Quem somos",
      body: "Somos a ADVEC — Assembleia de Deus Vitória em Cristo, liderada pelo Pr. Silas Malafaia. Em Niterói, fazemos parte dessa grande família, unida pela Palavra de Deus. Seja bem-vindo: aqui você tem lugar.",
    },
    {
      kind: "text", title: "Nossa missão", // [site] advec.org/missao
      body: "Propagar o Evangelho, discipular pessoas, batizá-las e edificar o corpo de Cristo.",
    },
    {
      kind: "values", title: "Nossos pilares", // [site] os cinco pilares; textos curtos são ilustrativos
      data: {
        items: [
          { title: "Oração", text: "Dependência de Deus em todas as coisas." },
          { title: "Visão", text: "Olhar para onde Deus quer nos levar." },
          { title: "Unidade", text: "Um só corpo, um só propósito." },
          { title: "Autoridade", text: "Respeito à liderança que Deus levantou." },
          { title: "Palavra de Deus", text: "O alicerce que nos une." },
        ],
      },
    },
    {
      kind: "quote", title: "Mateus 28:19",
      body: "Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo.",
    },
  ],
  contact: Object.keys(contactData).length
    ? [{ kind: "contact", title: "Venha nos visitar", body: NITEROI.atendimento || undefined, data: contactData }]
    : [],
  leaders: [
    { name: "Pr. Silas Malafaia", roleTitle: "Pastor presidente da ADVEC", bio: "Lidera a ADVEC desde 2010." }, // [site] advec.org/quem-somos
    ...NITEROI.pastores,
  ],
  services: NITEROI.cultos.map((service) => ({ ...service, location: NITEROI.local })),

  // Eventos ILUSTRATIVOS (datas relativas a hoje): ajuste nomes e datas com a agenda real.
  events: [
    {
      title: "Culto de Santa Ceia", summary: "Um momento de comunhão com toda a igreja.",
      description: "Venha participar da Ceia do Senhor com sua família. Traga um amigo!",
      startsAt: nextWeekday(0, 18, 30), location: NITEROI.local, standby: true, theme: "gold",
    },
    {
      title: "Conferência Connect", summary: "Uma noite de louvor e Palavra para a juventude.",
      description: "Louvor, Palavra e comunhão com os jovens da ADVEC. Inscrição gratuita, vagas limitadas.",
      startsAt: nextWeekday(6, 19, 0, 1), location: NITEROI.local,
      enrollment: { until: nextWeekday(5, 23, 0, 1), capacity: 200 }, standby: true, theme: "sunset",
    },
    {
      title: "Encontro Famílias Vitoriosas", summary: "Uma noite para fortalecer o seu casamento.",
      description: "Palestra, louvor e um tempo especial para casais. Vagas limitadas.",
      startsAt: nextWeekday(5, 19, 30, 2), location: NITEROI.local,
      enrollment: { until: nextWeekday(3, 23, 0, 2), capacity: 60 }, standby: true, theme: "rose",
    },
    {
      title: "Encontro das Vitoriosas", summary: "Uma manhã especial para as mulheres da igreja.",
      description: "Louvor, Palavra e comunhão entre mulheres. Traga uma amiga!",
      startsAt: nextWeekday(6, 9, 0, 3), location: NITEROI.local,
      enrollment: { until: nextWeekday(4, 23, 0, 3) }, theme: "forest",
    },
  ],
  baptism: [
    {
      title: "Batismo nas águas", summary: "Declare publicamente a sua fé em Jesus.",
      description: "Pré-requisito: concluir a classe de novos convertidos (UNA). Leve roupa branca e toalha.",
      startsAt: nextWeekday(0, 9, 0, 3), location: NITEROI.local,
      enrollment: { until: nextWeekday(0, 23, 0, 2), capacity: 40 }, standby: true, theme: "ocean",
    },
  ],
  // [site] departamentos de advec.org/bemvindo
  ministries: [
    { title: "Connect", summary: "Ministério de jovens.", enrollment: {}, theme: "sunset" },
    { title: "Interligados", summary: "Ministério de adolescentes.", enrollment: {}, theme: "ocean" },
    { title: "Interligados Kids", summary: "Crianças de 0 a 11 anos aprendendo a Palavra.", enrollment: {}, theme: "gold" },
    { title: "Vitoriosas", summary: "Ministério de mulheres.", enrollment: {}, theme: "rose" },
    { title: "Homens Vencedores", summary: "Ministério de homens.", enrollment: {}, theme: "forest" },
    { title: "Famílias Vitoriosas", summary: "Casais e famílias firmados na Palavra.", enrollment: {}, theme: "rose" },
    { title: "ADVEC Music", summary: "Louvor nos cultos e eventos.", enrollment: {}, theme: "sunset" },
    { title: "Intercessão", summary: "Oração pelas pessoas e pelos pedidos da igreja.", enrollment: {}, theme: "ocean" },
    { title: "Comunicação", summary: "Fotos, vídeos, transmissão e redes sociais.", enrollment: {}, theme: "gold" },
    { title: "Surdos", summary: "Ministério em Libras.", enrollment: {}, theme: "forest" },
  ],
  // Turmas ILUSTRATIVAS da Escola da Palavra.
  courses: [
    {
      title: "UNA — Novos convertidos", summary: "Os primeiros passos na caminhada com Jesus.",
      startsAt: nextWeekday(0, 9), enrollment: { capacity: 40 }, theme: "ocean",
      sessions: [{ weekday: 0, start: "09:00", room: "Sala UNA" }],
    },
    {
      title: "EDP — Classes bíblicas", summary: "Estudo da Palavra para jovens e adultos.",
      startsAt: nextWeekday(0, 9), enrollment: { capacity: 60 }, theme: "gold",
      sessions: [{ weekday: 0, start: "09:00", room: "Templo" }],
    },
    {
      title: "Escola de Música", summary: "Aprenda um instrumento e sirva no louvor.",
      startsAt: nextWeekday(6, 9, 0, 1), enrollment: { capacity: 30 }, theme: "sunset",
      sessions: [{ weekday: 6, start: "09:00", room: "Sala de música" }],
    },
  ],
  lifeGroups: { city: "Niterói", groups: NITEROI.gruposDeVida },
  testimonies: [],
  // [site] redes oficiais em advec.org/quem-somos
  social: [
    ...(NITEROI.instagramLocal ? [{ kind: "instagram" as const, label: "Instagram Niterói", url: NITEROI.instagramLocal }] : []),
    { kind: "instagram", label: "Instagram ADVEC", url: "https://www.instagram.com/advecoficial" },
    { kind: "youtube", label: "YouTube ADVEC", url: "https://www.youtube.com/channel/UC7_l-wN34CPeCLFoa__Wd3A" },
    { kind: "facebook", label: "Facebook ADVEC", url: "https://www.facebook.com/advecoficial" },
    { kind: "site", label: "Site advec.org", url: "https://advec.org" },
  ],
  pix: NITEROI.pix,
};
