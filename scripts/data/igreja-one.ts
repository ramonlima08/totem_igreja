// Igreja One: igreja fictícia de demonstração (nomes, endereço e chaves Pix inventados).
import { daysFromNow, type ChurchContent } from "../lib/seed-content";

export const IGREJA_ONE: ChurchContent = {
  about: [
    {
      kind: "text", title: "Quem somos",
      body: "Somos uma família de fé que ama a Deus e as pessoas. Há mais de 20 anos servimos nossa cidade com a Palavra, o louvor e o cuidado de uns pelos outros. Aqui você é recebido como parte da família.",
    },
    {
      kind: "values", title: "Nossos valores",
      data: {
        items: [
          { title: "Amor a Deus", text: "Adoração sincera em tudo o que fazemos." },
          { title: "Família", text: "Lares fortes e firmados na Palavra." },
          { title: "Comunhão", text: "Ninguém caminha sozinho por aqui." },
          { title: "Missões", text: "Levar esperança à cidade e às nações." },
        ],
      },
    },
    { kind: "quote", title: "Mateus 18:20", body: "Porque onde estiverem dois ou três reunidos em meu nome, aí estou eu no meio deles." },
    {
      kind: "text", title: "Nossa visão",
      body: "Ser uma igreja relevante, que forma discípulos, fortalece famílias e transforma a comunidade ao seu redor pelo amor de Cristo.",
    },
  ],
  contact: [
    {
      kind: "contact", title: "Venha nos visitar", body: "A secretaria atende de terça a sábado, das 9h às 17h.",
      data: {
        address: "Rua da Esperança, 100 — Campo Grande, Rio de Janeiro/RJ",
        phone: "(21) 0000-0000",
        whatsapp: "(21) 90000-0000",
        email: "contato@igrejaone.com.br",
      },
    },
  ],
  leaders: [
    { name: "Pr. Ricardo Moreira", roleTitle: "Pastor presidente", bio: "Casado com a Pra. Helena, lidera a igreja há 15 anos com foco em ensino e famílias." },
    { name: "Pra. Helena Moreira", roleTitle: "Pastora", bio: "Coordena o ministério de mulheres e o aconselhamento pastoral." },
    { name: "Pr. André Santos", roleTitle: "Pastor de jovens", bio: "Apaixonado por ver a nova geração firmada em Cristo." },
    { name: "Ev. Marcos Lima", roleTitle: "Ministério de louvor", bio: "Lidera músicos e cantores nos cultos e eventos." },
    { name: "Miss. Juliana Costa", roleTitle: "Ministério infantil", bio: "Cuida das crianças com criatividade e muito amor." },
    { name: "Dc. Paulo Ribeiro", roleTitle: "Diaconia e ação social", bio: "Organiza a recepção e os projetos de ajuda à comunidade." },
  ],
  services: [
    { title: "Escola Bíblica Dominical", weekday: 0, start: "09:00", end: "10:30", description: "Classes para todas as idades", location: "Templo principal" },
    { title: "Culto da Família", weekday: 0, start: "18:00", end: "20:00", description: "Louvor, Palavra e Santa Ceia no 1º domingo", location: "Templo principal" },
    { title: "Culto de Ensino", weekday: 3, start: "19:30", end: "21:00", description: "Estudo da Palavra no meio da semana", location: "Templo principal" },
    { title: "Culto de Oração", weekday: 5, start: "20:00", end: "21:30", description: "Intercessão e clamor pela cidade", location: "Templo principal" },
    { title: "Culto de Jovens", weekday: 6, start: "19:00", end: "21:30", description: "Juventude One: louvor, Palavra e comunhão", location: "Templo principal" },
  ],
  events: [
    {
      title: "Culto de Santa Ceia", summary: "Um momento especial de comunhão com toda a igreja.",
      description: "Venha participar da Ceia do Senhor com sua família. Traga um amigo!",
      startsAt: daysFromNow(3, 18), location: "Templo principal", standby: true, theme: "gold",
    },
    {
      title: "Conferência Geração Eleita", summary: "Três noites de louvor e Palavra para a juventude.",
      description: "Preletores convidados, bandas e muita comunhão. Inscrição gratuita, vagas limitadas.",
      startsAt: daysFromNow(10, 19, 30), endsAt: daysFromNow(12, 22), location: "Templo principal",
      enrollment: { until: daysFromNow(9, 23), capacity: 300 }, standby: true, theme: "sunset",
    },
    {
      title: "Encontro de Casais", summary: "Uma noite para fortalecer o seu casamento.",
      description: "Jantar especial, palestra e dinâmicas para casais. Vagas limitadas.",
      startsAt: daysFromNow(17, 19, 30), location: "Salão de festas",
      enrollment: { until: daysFromNow(15, 23), capacity: 40 }, standby: true, theme: "rose",
    },
    {
      title: "Retiro Espiritual", summary: "Quatro dias de descanso e presença de Deus.",
      description: "Hospedagem, alimentação e programação completa no sítio da igreja.",
      startsAt: daysFromNow(45, 8), endsAt: daysFromNow(48, 16), location: "Sítio Monte Sião",
      enrollment: { until: daysFromNow(40, 23), capacity: 120 }, theme: "forest",
    },
  ],
  baptism: [
    {
      title: "Batismo nas águas", summary: "Declare publicamente a sua fé em Jesus.",
      description: "Pré-requisito: participar das duas aulas de preparação aos sábados. Leve roupa branca e toalha.",
      startsAt: daysFromNow(24, 9), location: "Templo principal",
      enrollment: { until: daysFromNow(20, 23), capacity: 30 }, standby: true, theme: "ocean",
    },
  ],
  ministries: [
    { title: "Louvor", summary: "Cante ou toque nos cultos e eventos.", enrollment: {}, theme: "sunset" },
    { title: "Kids", summary: "Ensine a Palavra às crianças de forma criativa.", enrollment: {}, theme: "gold" },
    { title: "Mídia e comunicação", summary: "Fotos, vídeos, transmissão e redes sociais.", enrollment: {}, theme: "ocean" },
    { title: "Recepção", summary: "Seja o primeiro sorriso de quem chega.", enrollment: {}, theme: "rose" },
    { title: "Intercessão", summary: "Ore pelas pessoas e pelos pedidos da igreja.", enrollment: {}, theme: "forest" },
    { title: "Ação social", summary: "Sirva a comunidade com amor e cuidado.", enrollment: {}, theme: "ocean" },
  ],
  courses: [
    {
      title: "Fundamentos da Fé", summary: "Para novos convertidos: os primeiros passos na caminhada cristã.",
      startsAt: daysFromNow(14, 19, 30), enrollment: { capacity: 35 }, theme: "ocean",
      sessions: [{ weekday: 2, start: "19:30", room: "Sala 1" }],
    },
    {
      title: "Família segundo Deus", summary: "Princípios bíblicos para casamento e criação de filhos.",
      startsAt: daysFromNow(21, 19, 30), enrollment: { capacity: 35 }, theme: "rose",
      sessions: [{ weekday: 4, start: "20:00", room: "Sala 2" }],
    },
    {
      title: "Escola de Líderes", summary: "Formação para quem deseja servir liderando pessoas.",
      startsAt: daysFromNow(28, 19, 30), enrollment: { capacity: 35 }, theme: "gold",
      sessions: [{ weekday: 6, start: "09:00", room: "Auditório" }],
    },
  ],
  lifeGroups: {
    city: "Rio de Janeiro",
    groups: [
      { name: "GV Recomeço", neighborhood: "Campo Grande", weekday: 2, start: "20:00", audience: "Famílias", host: "Casa da Ir. Márcia" },
      { name: "GV Juventude One", neighborhood: "Campo Grande", weekday: 5, start: "19:30", audience: "Jovens", host: "Casa do Lucas e da Bia" },
      { name: "GV Mulheres de Fé", neighborhood: "Bangu", weekday: 3, start: "15:00", audience: "Mulheres", host: "Casa da Ir. Rosa" },
      { name: "GV Casais Firmes", neighborhood: "Bangu", weekday: 4, start: "20:00", audience: "Casais", host: "Casa do Rafael e da Ana" },
      { name: "GV Luz do Mundo", neighborhood: "Realengo", weekday: 2, start: "19:30", audience: "Famílias", host: "Casa do Ir. Jorge" },
      { name: "GV Homens de Valor", neighborhood: "Realengo", weekday: 4, start: "20:00", audience: "Homens", host: "Casa do Dc. Paulo" },
      { name: "GV Esperança", neighborhood: "Santa Cruz", weekday: 3, start: "19:30", audience: "Famílias", host: "Casa da Ir. Lúcia" },
      { name: "GV Nova Geração", neighborhood: "Guaratiba", weekday: 6, start: "17:00", audience: "Adolescentes", host: "Casa da Miss. Juliana" },
    ],
  },
  testimonies: [
    { title: "Minha família foi restaurada", person: "Cláudia e Roberto", body: "Estávamos a ponto de nos separar. No Encontro de Casais entendemos o que Deus queria para nós. Hoje nosso lar é outro." },
    { title: "Encontrei um propósito", person: "Thiago, 19 anos", body: "Cheguei na igreja pelo convite de um amigo do Grupo de Vida. Lá descobri que Deus tinha um plano para minha vida." },
    { title: "Deus proveu no tempo certo", person: "Dona Fátima", body: "Fiquei desempregada e a igreja orou comigo toda semana. Em dois meses fui contratada. Toda honra a Deus!" },
  ],
  // Links genéricos e chaves Pix de DEMONSTRAÇÃO (example.com não recebe Pix).
  social: [
    { kind: "instagram", label: "Instagram", url: "https://www.instagram.com/" },
    { kind: "youtube", label: "YouTube", url: "https://www.youtube.com/" },
    { kind: "whatsapp", label: "WhatsApp", url: "https://wa.me/" },
    { kind: "site", label: "Site", url: "https://example.com/" },
  ],
  pix: [
    { label: "Dízimos e ofertas", keyType: "email", key: "dizimos@example.com", receiverName: "IGREJA ONE", receiverCity: "RIO DE JANEIRO", description: "Contribua com a obra de Deus" },
    { label: "Missões", keyType: "email", key: "missoes@example.com", receiverName: "IGREJA ONE", receiverCity: "RIO DE JANEIRO", description: "Ajude a levar o Evangelho" },
  ],
};
