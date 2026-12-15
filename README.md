# Acolhe

Sistema de **totem de autoatendimento para igrejas**: uma tela touch na entrada da igreja onde
visitantes e membros conhecem a igreja, veem cultos e eventos, fazem inscrições, deixam pedidos de
oração e contribuem via Pix — e a liderança recebe os contatos para dar o próximo passo.

Feito para atender **várias igrejas** (multi-tenant) a partir de uma única instalação, com cada
igreja escolhendo e configurando os seus módulos.

> O produto se chama **Acolhe** (RJ Sites Sistemas e Serviços). O repositório e a pasta continuam
> com o nome antigo, `totem_igreja`.

> **Status:** em desenvolvimento. O modelo de dados está completo, o login e o cadastro de igrejas
> funcionam e as telas do totem estão prontas para demonstração. Painel de conteúdo da igreja,
> modo offline completo e envio de WhatsApp são as próximas etapas.

---

## Sumário

- [Como funciona](#como-funciona)
- [Módulos do totem](#módulos-do-totem)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Rodando localmente](#rodando-localmente)
- [Demonstração em um tablet](#demonstração-em-um-tablet)
- [Deploy (Vercel)](#deploy-vercel)
- [Imagens (Cloudflare R2)](#imagens-cloudflare-r2)
- [Scripts](#scripts)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Roadmap](#roadmap)

---

## Como funciona

```
┌──────────────────────┐        ┌──────────────────────────┐        ┌──────────────────┐
│  Totem (tablet       │ HTTPS  │  Next.js (front + back)  │  SQL   │  PostgreSQL 18   │
│  Android + Fully     │◄──────►│  telas, server actions,  │◄──────►│  multi-tenant    │
│  Kiosk Browser)      │        │  painel administrativo   │        │  com RLS         │
└──────────────────────┘        └────────────┬─────────────┘        └──────────────────┘
                                             │ fila de avisos
                                             ▼
                                ┌──────────────────────────┐
                                │  WhatsApp dos líderes    │
                                │  (Evolution API → Meta)  │
                                └──────────────────────────┘
```

1. **No totem** — o tablet abre `https://<seu-dominio>/totem/<slug-da-igreja>` em modo quiosque.
   Parado, ele mostra a **tela de descanso** (relógio, próximo culto, eventos em destaque e artes
   da igreja). O totem pode ser **horizontal ou vertical** — a igreja escolhe no painel. Ao
   toque, abre o **menu** com os módulos da igreja. Sem toque por 60 s, volta ao descanso.
2. **Inscrições e contatos** — formulários do totem (visitante, evento, batismo, grupo de vida,
   pedido de oração…) chegam na **caixa de entrada** da igreja.
3. **Avisos aos líderes** — cada envio pode gerar uma mensagem de WhatsApp para o responsável pelo
   módulo/item (ex.: inscrição no Encontro de Casais → líder do ministério de casais).
4. **Painel administrativo** — a plataforma cadastra igrejas e planos; cada igreja gerencia o seu
   conteúdo e as suas pessoas.

### Regras importantes

- **Isolamento por igreja:** todo dado de igreja tem `tenant_id` e é protegido por *Row Level
  Security* no Postgres — uma igreja nunca enxerga dados de outra.
- **Pensado para offline:** todo o conteúdo do totem é entregue como um único *snapshot*; a
  navegação acontece no próprio aparelho.
- **Vagas limitadas offline:** se o totem estiver sem internet, eventos com vagas limitadas mostram
  um aviso de *instabilidade momentânea* e não abrem o formulário (a vaga só pode ser confirmada no
  servidor). Itens sem limite de vagas aceitam fila offline.
- **Envio sem duplicidade:** o id de cada inscrição nasce no aparelho; reenviar não duplica.

---

## Módulos do totem

Cada igreja ativa, ordena e renomeia os módulos que quiser.

| Módulo | O que mostra / faz |
|---|---|
| **Nossa igreja** | Quem somos, valores, versículo, visão |
| **Nossa liderança** | Pastores e líderes com cargo e uma breve apresentação |
| **Cultos** | Horários por dia da semana, com destaque para "acontecendo agora" |
| **Eventos** | Próximos eventos com data, local e inscrição |
| **Grupos de Vida** | Grupos por bairro e público, com "Quero participar" |
| **Ministérios** | Áreas de serviço para quem quer ser voluntário |
| **Sou visitante** | Ficha de visitante para a equipe de recepção entrar em contato |
| **Batismo** | Inscrição para a próxima turma de batismo |
| **Escola da Palavra** | Cursos e turmas com inscrição |
| **Pedidos de oração** | Pedido com nome opcional (pode ser anônimo) |
| **Dízimos e ofertas** | QR Code Pix (BR Code gerado pelo sistema) e chave para copiar |
| **Testemunhos** | Histórias da igreja |
| **Fale conosco** | Endereço, telefone, WhatsApp e e-mail |
| **Redes sociais** | QR Codes para Instagram, YouTube, WhatsApp e site |

---

## Tecnologias

| Camada | Escolha |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions, Cache Components) + React 19 |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS 4 — tokens com a identidade visual ADVEC em `src/app/globals.css` |
| Banco | PostgreSQL 18 + [Drizzle ORM](https://orm.drizzle.team) |
| Autenticação | [Better Auth](https://www.better-auth.com) |
| Validação | Zod 4 |
| Ícones / QR | lucide-react, qrcode |
| Totem | Tablet Android com [Fully Kiosk Browser](https://www.fully-kiosk.com) |
| WhatsApp | Evolution API (provedor trocável — preparado para a API oficial da Meta) |

---

## Arquitetura

O código segue **Clean Architecture por módulo**, com SOLID e Clean Code. Os detalhes estão em
[`docs/arquitetura.md`](docs/arquitetura.md) — leia antes de contribuir.

```
src/modules/<contexto>/
├── domain/          regras e tipos puros (sem framework, sem banco)
├── application/     casos de uso — um por arquivo, retornam Result<T, DomainError>
├── infrastructure/  implementações das portas (Drizzle, QR Code, hash de senha…)
├── compose.ts       monta os casos de uso com as implementações
└── index.ts         composition root (server-only)
```

- As dependências apontam sempre **para dentro** (infraestrutura → aplicação → domínio).
- As rotas em `src/app` são finas: validam a entrada e chamam um caso de uso.
- **Multi-tenant no banco:** filtro por `tenant_id` nos repositórios **e** RLS. Cada transação
  define o contexto (`withTenant` / `withPlatform`) via `set_config`, lido pelas políticas.
- Triggers, funções e políticas RLS ficam em migrations SQL manuais em `drizzle/`.
  **Nunca edite uma migration já aplicada** — crie uma nova.

### Modelo de dados (resumo)

| Grupo | Tabelas |
|---|---|
| 1. Plataforma e acesso | usuários/sessões (Better Auth), planos, igrejas, membros |
| 2. Módulos | catálogo de tipos, módulos da igreja, permissões por módulo |
| 3. Conteúdo | seções de página, pessoas, cultos, itens (eventos, cursos…), turmas, bairros, grupos de vida, testemunhos, links, chaves Pix, slides |
| 4. Pessoas e caixa de entrada | pessoas, termos de consentimento, envios do totem e histórico |
| 5. Avisos | contatos, rotas de notificação, configuração do WhatsApp (segredo cifrado), modelos de mensagem, fila de saída |
| 6. Totens | aparelhos pareados (limite por plano), snapshots de conteúdo |
| 7. Auditoria | log imutável de alterações |

---

## Rodando localmente

### Pré-requisitos

- Node.js 20+
- PostgreSQL 18 (local, Docker ou na nuvem)

### Passo a passo

```bash
# 1. Dependências
npm install

# 2. Variáveis de ambiente
cp .env.example .env
#    preencha DATABASE_URL e BETTER_AUTH_SECRET
#    (gere o segredo com: node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")

# 3. Banco
npm run db:check      # testa a conexão
npm run db:migrate    # cria as tabelas, funções e políticas

# 4. Dados iniciais (somente desenvolvimento)
npm run db:seed       # planos, super admin e a "Igreja One"
npm run db:seed:demo  # conteúdo fictício completo da Igreja One

# 5. Servidor
npm run dev
```

| Endereço | O que é |
|---|---|
| http://localhost:3000/login | Login do painel |
| http://localhost:3000/platform/igrejas | Plataforma: cadastro de igrejas (super admin) |
| http://localhost:3000/admin | Suas igrejas (abre o painel de cada uma) |
| http://localhost:3000/admin/igrejas/igreja-one/menu | Menu do totem da Igreja One |
| http://localhost:3000/admin/senha | Alterar senha |
| http://localhost:3000/totem/igreja-one | **Totem da Igreja One** |

> O seed cria um super admin com credenciais de desenvolvimento (veja `scripts/seed.ts`).
> Ele se recusa a rodar com `NODE_ENV=production`. **Troque a senha em qualquer ambiente público.**

---

## Demonstração em um tablet

Com o PC e o tablet no mesmo Wi-Fi:

```bash
npm run db:seed:demo   # atualiza as datas dos eventos de demonstração
npm run build
npm run start:tablet   # servidor acessível pela rede local
```

No tablet, abra `http://<IP-do-PC>:3000/totem/igreja-one` (descubra o IP com `ipconfig`). Na
primeira execução, o Windows pode pedir para liberar o Node no firewall — permita em **rede privada**.

No **Fully Kiosk Browser**, use essa URL como *Start URL* e ative o modo quiosque.

> Os dados de demonstração são fictícios: chaves Pix e links usam `example.com` e não devem ser
> usados para contribuições reais.

---

## Deploy (Vercel)

1. **Banco:** crie um PostgreSQL na Vercel (Storage → Neon) e conecte ao projeto. A Vercel cria a
   variável `DATABASE_URL` sozinha.
2. **Variáveis do projeto** (Settings → Environment Variables):

   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | criada pela integração do banco |
   | `BETTER_AUTH_SECRET` | segredo aleatório **novo** (não reutilize o de desenvolvimento) |
   | `BETTER_AUTH_URL` | endereço público, ex.: `https://totem-igreja.vercel.app` |
   | `S3_*` | storage das imagens (ver [Imagens](#imagens-cloudflare-r2)) |

3. **Deploy.** A Vercel roda o script `vercel-build` (no lugar do `build`):

   ```bash
   drizzle-kit migrate                                 # aplica só as migrations pendentes
   tsx scripts/seed-advec-niteroi.ts --completar       # cria o que falta, sem apagar nada
   next build
   ```

   O modo `--completar` é seguro a cada deploy: cria planos, admin e igreja se não existirem e
   preenche **só os módulos que ainda estão vazios** no banco. Ou seja, um módulo novo no arquivo
   de dados (ex.: Grupos de Vida Vitoriosa) aparece no próximo deploy, e o que já existe —
   conteúdo, inscrições e senha — fica como está. Migrations e seed usam `DATABASE_URL_UNPOOLED`
   (conexão direta) quando existir.

4. Abra `https://<seu-dominio>/totem/advec-niteroi`.
5. **Troque a senha:** entre em `/login` com o admin do seed e vá em **Alterar senha**.

**Atualizar o conteúdo depois** (ex.: depois de editar `scripts/data/advec-niteroi.ts`): crie o
arquivo `.env.vercel` (já ignorado pelo git) com `DATABASE_URL=` + a conexão sem pooling do banco
da Vercel e rode `npm run db:seed:advec:vercel`. Esse comando apaga e recria o conteúdo e as
inscrições da igreja (a senha é mantida).

> O seed da ADVEC Niterói lê `scripts/data/advec-niteroi.ts`. Preencha o bloco `NITEROI`
> (endereço, contatos, pastores, horários e chave Pix) antes do primeiro deploy. Módulos sem
> conteúdo ficam fora do menu.

> **RLS:** no banco da Vercel o usuário não é superuser, então as políticas de RLS valem de verdade
> (as tabelas usam `FORCE ROW LEVEL SECURITY`). O fluxo acima foi testado nessas condições.

---

## Imagens (Cloudflare R2)

As imagens enviadas no painel são reduzidas no navegador, comprimidas no servidor (WebP, lado maior
até 1920 px, sem metadados) e gravadas num storage **compatível com S3**. O banco guarda só os dados
do arquivo (tabela `media`); uma foto de celular de 3–8 MB vira ~200–400 KB.

- **Desenvolvimento:** sem `S3_BUCKET`, os arquivos ficam em `.media/` e são servidos por `/media/...`.
- **Produção (recomendado: Cloudflare R2):** 10 GB grátis e tráfego de saída sem custo.
  1. No painel da Cloudflare, crie um bucket R2 e ative o acesso público (domínio próprio ou `r2.dev`).
  2. Crie um token de API do R2 com permissão de leitura e escrita **só nesse bucket**.
  3. Configure as variáveis:

     | Variável | Valor |
     |---|---|
     | `S3_BUCKET` | nome do bucket |
     | `S3_ENDPOINT` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
     | `S3_REGION` | `auto` |
     | `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | chaves do token |
     | `S3_PUBLIC_URL` | domínio público do bucket, ex.: `https://midia.seudominio.com.br` |

- **VPS:** funciona igual com MinIO (mesmas variáveis apontando para ele) ou com o disco do servidor
  (sem `S3_BUCKET`, com `MEDIA_LOCAL_DIR` numa pasta persistente). Na Vercel o disco não serve: lá o
  R2 é obrigatório.

---

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run vercel-build` | Build na Vercel: migrations + seed `--completar` + build |
| `npm start` | Servidor de produção |
| `npm run start:tablet` | Servidor de produção acessível na rede local (porta 3000) |
| `npm run lint` | ESLint |
| `npm run db:check` | Testa a conexão com o banco |
| `npm run db:generate` | Gera migration a partir do schema Drizzle |
| `npm run db:new <nome>` | Cria migration SQL manual (triggers, RLS, funções) |
| `npm run db:migrate` | Aplica as migrations pendentes |
| `npm run db:studio` | Abre o Drizzle Studio |
| `npm run db:seed` | Planos, super admin e Igreja One (dev) |
| `npm run db:seed:demo` | Conteúdo de demonstração da Igreja One (dev) |
| `npm run db:seed:advec` | Planos, admin, ADVEC Niterói e conteúdo do totem (banco do `.env`) |
| `npm run db:migrate:vercel` | Aplica as migrations no banco do `.env.vercel` |
| `npm run db:seed:advec:vercel` | Seed da ADVEC Niterói no banco do `.env.vercel` |

---

## Estrutura de pastas

```
├── docs/arquitetura.md       regras de arquitetura e convenções
├── drizzle/                  migrations (SQL gerado + manual)
├── scripts/                  seeds e utilitários de banco
│   ├── data/                 conteúdo de cada igreja (Igreja One, ADVEC Niterói)
│   └── lib/                  base comum dos seeds
└── src/
    ├── app/
    │   ├── (auth)/           login
    │   ├── (platform)/       área da plataforma (super admin)
    │   ├── (admin)/          painel da igreja
    │   └── (totem)/          telas do totem
    ├── db/                   cliente, contexto de tenant (RLS) e schema Drizzle
    ├── lib/                  auth e sessão
    ├── modules/
    │   ├── tenancy/          igrejas, planos, módulos padrão
    │   └── kiosk/            snapshot do totem, Pix, envio de formulários
    ├── shared/               kernel (Result, erros, tipos) e componentes de UI
    └── proxy.ts              proteção das rotas do painel
```

---

## Roadmap

- [x] Modelo de dados multi-tenant com RLS (grupos 1–7)
- [x] Login e cadastro de igrejas
- [x] Telas do totem (descanso, menu e os 14 módulos)
- [x] Formulários do totem gravando na caixa de entrada
- [x] Troca de senha no painel
- [x] Painel da igreja: acesso por equipe e menu do totem (mostrar, ocultar, renomear, ordenar)
- [x] Cultos e horários no painel
- [x] Eventos, batismo, ministérios e cursos no painel (turmas, vagas, prazo, cor, descanso)
- [x] Grupos de vida no painel (bairro, endereço, dia, horário, público, anfitrião)
- [x] Liderança e páginas (Nossa igreja, Fale conosco) no painel
- [x] Pix e redes sociais no painel
- [x] Imagens opcionais: líderes, capas de eventos, ministérios e cultos, artes do descanso
- [x] Totem horizontal ou vertical (escolha da igreja)
- [ ] Fotos de grupos de vida e blocos de imagem das páginas
- [x] Caixa de entrada: filtros, busca, situação, inscrição, anotações, histórico e planilha CSV
- [x] Equipe: adicionar administradores e editores (senha provisória) e permissões por módulo
- [ ] Caixa de entrada no painel
- [ ] Envio de WhatsApp aos líderes (Evolution API)
- [ ] Pareamento de totens e modo offline completo (Service Worker + fila)
- [ ] Usuário de banco sem superuser para produção

---

Feito com ❤️ para servir igrejas.
