# Arquitetura — Acolhe

Sistema multi-tenant de totens para igrejas: um app Next.js (App Router) com o
**totem** (público, offline-first, roda no Fully Kiosk/Android), o **admin** de
cada igreja e o **super admin** da plataforma, sobre um único Postgres.

## Princípios

- **Arquitetura desacoplada (Clean Architecture / portas e adaptadores).** Regra
  de negócio não conhece Next.js, Drizzle, Better Auth nem Evolution API. Essas
  tecnologias ficam nas bordas e podem ser trocadas sem mexer no domínio.
- **SOLID**, em especial:
  - *S* — um caso de uso por arquivo, uma responsabilidade por módulo.
  - *O/L* — novos tipos de módulo do totem e novos provedores (WhatsApp, storage)
    entram como novas implementações de uma interface, sem `if` espalhado.
  - *I* — interfaces pequenas e específicas (`SubmissionRepository`,
    `MessageSender`), não um "repositório genérico" gigante.
  - *D* — casos de uso dependem de interfaces (portas); as implementações
    concretas são injetadas na *composition root* do módulo.
- **Clean Code.** Nomes que explicam a intenção, funções curtas, sem comentário
  que repete o código, sem números/strings mágicos, erros explícitos.
- **Tenant no banco.** Banco único, schema compartilhado, coluna `tenant_id` em
  toda tabela de igreja, com duas camadas de proteção:
  1. Todo repositório recebe o `TenantContext` e filtra por `tenant_id`.
  2. **RLS no Postgres** como rede de segurança: o acesso a dados de igreja roda
     dentro de `withTenant(tenantId, fn)`, que abre uma transação e faz
     `set_config('app.tenant_id', ..., true)`; as policies usam
     `app.current_tenant_id()`.

## Camadas e dependências

```
app/ (rotas, server actions, route handlers)   ← apresentação: fina
   │ chama
modules/<contexto>/application  (casos de uso)
   │ depende de interfaces de
modules/<contexto>/domain       (entidades, regras, portas)
   ▲ implementadas por
modules/<contexto>/infrastructure (Drizzle, Better Auth, Evolution, storage)
```

Regra de dependência: **as setas só apontam para dentro**. `domain` não importa
nada de fora dele; `application` importa só `domain` e `shared/kernel`;
`infrastructure` implementa as portas; `app/` só chama casos de uso via a
composition root (`modules/<contexto>/index.ts`).

## Estrutura de pastas

```
src/
  app/
    (totem)/            # telas do totem (client-side, lê o snapshot local)
    (admin)/admin/      # painel da igreja
    (platform)/platform/# super admin
    api/                # route handlers (auth, sync do totem, webhooks)
  modules/
    tenancy/            # igrejas, planos, membros, permissões
      domain/           # entidades, value objects, interfaces (portas)
      application/      # casos de uso (ex.: create-tenant.ts)
      infrastructure/   # repositórios Drizzle, adaptadores
      compose.ts        # composeTenancy(run): liga casos de uso às implementações
      index.ts          # composition root do app (server-only), usa compose.ts
    content/ submissions/ notifications/ devices/ ...
  shared/
    kernel/             # Result, erros de domínio, ids, tipos base
    ui/                 # design system (componentes de apresentação)
  db/
    schema/             # tabelas Drizzle (um arquivo por grupo)
    client.ts           # createDb(pool) — sem server-only (scripts usam)
    context.ts          # createDbContext(db): withDbContext/withTenant/withPlatform
    index.ts            # singleton do app (server-only)
    tenant.ts           # contexto ligado ao singleton (server-only)
  lib/                  # integrações transversais (auth, env)
drizzle/                # migrations SQL versionadas
```

## Convenções

- **IDs**: `uuid` gerado com `uuidv7()` (Postgres 18). Envios do totem trazem o
  id gerado no próprio aparelho (idempotência da fila offline). O totem não lê
  inscrições (RLS), então não dá para usar `ON CONFLICT DO NOTHING`: o servidor
  insere e trata chave duplicada (`23505`) como "já recebido".
- **Segredos de integração** (chave da Evolution API / Meta): cifrados pela
  aplicação (AES-GCM, chave no ambiente) antes de gravar em
  `messaging_configs.secret_ciphertext`; o banco nunca guarda o texto puro.
- **Avisos aos líderes**: a inscrição e as linhas de `notification_outbox` são
  gravadas na mesma transação; um worker envia em modo plataforma com
  `FOR UPDATE SKIP LOCKED` e reagenda falhas. O envio fica atrás de uma porta
  (`MessagingProvider`) com implementações Evolution e Meta.
- **Totem**: pareia com código curto (`devices.pairing_code`, validade curta) e
  recebe um token aleatório; o banco guarda só o SHA-256 (`token_hash`). Busca
  por código/token roda em modo plataforma (`withPlatform`) e depois toda a
  requisição usa `withTenant` da igreja do aparelho. Limite do plano: `TI003`.
- **Auditoria**: trigger `app.audit_row()` em tenants, tenant_members,
  member_module_permissions, pix_keys, messaging_configs e devices; segredos
  mascarados e heartbeat ignorado. `audit_log` não aceita UPDATE/DELETE (exceto
  retenção com `SET LOCAL app.audit_purge = 'on'`). Para tabela nova sensível,
  criar o trigger com as colunas da chave como argumentos.
- **Sessão e autorização**: `src/lib/session.ts` é a camada de acesso à sessão
  (`requireUser`, `requireSuperAdmin`). O `src/proxy.ts` só faz a checagem
  otimista do cookie; toda página, server action e caso de uso confere de novo.
  Casos de uso recebem um `Actor` vindo da sessão, nunca do formulário.
- **Cache Components**: leitura de sessão/banco fica em componente dentro de
  `<Suspense>`; o resto da página vira shell estático.
- **Seed**: `npm run db:seed` (só desenvolvimento) cria planos, o super admin
  `admin@teste.com` e a Igreja One usando os mesmos casos de uso do app.
- **Inscrição com vagas limitadas**: só online. Sem internet, o totem mostra aviso
  de instabilidade e não abre o formulário. Itens sem limite aceitam a fila offline.
  O banco recusa com SQLSTATE `TI001` (vagas esgotadas) e `TI002` (inscrições
  encerradas); a aplicação traduz esses códigos em mensagens.
- **Colunas**: `snake_case` no banco, `camelCase` no TypeScript; toda tabela de
  igreja tem `tenant_id`, `created_at`, `updated_at`.
- **Migrations**: `npm run db:generate` a partir do schema; triggers, functions e
  RLS em migrations SQL feitas à mão (`npm run db:new <nome>`). Nunca editar uma
  migration já aplicada — criar outra.
- **Erros**: casos de uso retornam `Result<T, DomainError>`; exceção só para o
  que é realmente inesperado.
- **Validação**: entrada externa (forms, API do totem) validada na borda antes
  de chegar ao caso de uso.
- **Server-only**: tudo que acessa banco ou segredos importa `server-only`.
- **Next.js 16**: antes de usar uma API do framework, conferir o guia em
  `node_modules/next/dist/docs/` (ver `AGENTS.md`). Ex.: `middleware` agora é
  `proxy`.

## Front-end

- Tailwind CSS 4 com tokens de design em `src/app/globals.css` (`@theme`).
- Visual moderno com a identidade da ADVEC: azul petróleo como primária,
  dourado como destaque, fundos claros e tipografia Montserrat.
- O tema de cada igreja (tenant) sobrescreve os tokens via `tenants.branding`.
- Totem: animar só `transform`/`opacity`, evitar blur e sombras pesadas, alvos
  de toque grandes (mín. 64px), textos legíveis a distância.

## Totem (`/totem/[slug]`)

- `modules/kiosk` monta o **snapshot**: um objeto serializável com todo o conteúdo publicado da igreja
  (módulos, itens, QR Codes e payload Pix já renderizados no servidor). É o futuro manifesto offline.
- A página do totem carrega o snapshot dentro de `<Suspense>` e entrega a um único client component
  (`KioskApp`). A navegação (descanso → início → módulo → detalhe → formulário) acontece toda no aparelho;
  sem toque por 60 s (120 s em formulário) volta para o descanso.
- Envio de formulário: server action `submitKioskForm(slug, payload)`. A igreja vem do endereço, nunca do
  aparelho; o id da submissão nasce no aparelho (uuid v4) e reenvio vira "já recebido".
- Itens com vagas limitadas e aparelho offline: aviso de **instabilidade momentânea**, sem campos.
- Animações só com `transform`/`opacity` (tokens `--animate-*` em `globals.css`); alvos de toque ≥ 64 px.
- Seeds: base comum em `scripts/lib` (`seed-base`: conexão, planos, admin, igreja; `seed-content`:
  conteúdo do totem a partir de um objeto `ChurchContent`). O conteúdo de cada igreja fica em
  `scripts/data/*.ts`; módulo sem conteúdo é desativado no menu. `--env-file=.env.vercel` aponta os
  scripts para outro banco (o `dotenv` não sobrescreve variáveis já definidas).
- Demonstração: `npm run db:seed:demo` (conteúdo fictício da Igreja One) e `npm run start:tablet`
  (servidor na rede local). Chaves Pix e links do seed são de exemplo (`example.com`).

## Painel da igreja (`/admin/igrejas/[slug]`)

- **Acesso:** `requireChurchAccess(slug)` (`src/lib/church-access.ts`) resolve a igreja pelo slug e o
  papel do usuário (`ChurchAccess` em `shared/kernel/church-access.ts`). Quem não é da equipe recebe
  404. Super admin entra com papel `platform`.
- **Permissões** ficam em funções puras do kernel (ex.: `canManageMenu`), usadas pelos casos de uso —
  a RLS garante o isolamento por igreja; o papel decide o que cada um pode fazer.
- **Módulo `content`**: casos de uso de edição do que o totem mostra. Recebem o `ChurchAccess`
  (nunca um tenant vindo do formulário). Primeiro recurso: menu do totem (mostrar/ocultar, renomear,
  ordenar).
- **Server actions** do painel: validam a entrada com zod, chamam `requireChurchAccess` de novo e o
  caso de uso, e usam `refresh()` (`next/cache`) para atualizar a tela.
- **Conteúdo por módulo:** editar conteúdo exige `canEditContent` — responsável e administradores
  sempre; editor só com `member_module_permissions.can_edit_content` no módulo (porta
  `ModulePermissions`, checada em `mayEditModule`). Validação de regras (ex.: término depois do
  início) fica no domínio (`validateSchedule`); o banco repete as regras críticas em CHECKs.
- Cultos (`/cultos`): listar por dia, criar, editar, ocultar do totem (`active`) e excluir.
- Itens com inscrição (`/conteudo/[modulo]`, um link no menu por módulo `enrollable`: Eventos,
  Batismo, Ministérios, Escola da Palavra): rascunho → publicado → arquivado, turmas
  (`item_sessions`, regravadas a cada salvar), vagas, prazo, tema e destaque no descanso.
  Item com inscrições não é excluído (FK de `submissions`): o caminho é arquivar.
- **Caixa de entrada** (módulo `inbox`, `/caixa-de-entrada`): lista com filtros na URL
  (`situacao`, `modulo`, `item`, `busca`), detalhe com situação, status da inscrição, anotações e
  histórico (`submission_events`, só cresce), e exportação CSV (`/exportar`, separador `;` com BOM
  para o Excel). Quem vê o quê é a RLS (`app.can_view_inbox`): responsável e administradores veem
  tudo; editor só os módulos com `can_view_inbox`. Reconfirmar inscrição respeita as vagas
  (trigger `TI001` → mensagem de vagas esgotadas).
- Grupos de vida (`/grupos`, primeiro módulo `directory`; o menu usa o nome do módulo, ex.:
  "Grupos de Vida Vitoriosa"): criar, editar, ativar/desativar e excluir (com pedidos de
  "Quero participar", só desativar). O bairro é digitado ou escolhido; o repositório reaproveita
  o bairro da mesma cidade sem diferenciar maiúsculas, ou cria um novo.
- Liderança (`/lideranca`, primeiro módulo `people`): pessoas com cargo e mini bio, ordem com
  ↑/↓ (é a ordem do totem), ocultar e excluir.
- Páginas (`/paginas/[modulo]`, módulos `page`): editor de blocos (texto, versículo, valores,
  contatos) salvo de uma vez — atualiza blocos com id, cria os novos e apaga os que saíram, na
  ordem enviada. "Oculto" = `status` draft. Blocos de imagem são mantidos (só ordem/visibilidade).
- Pix e redes sociais (`/qrcodes/[modulo]`, módulos `qrcodes`): links (o painel completa
  "@perfil", telefone do WhatsApp etc. no endereço do QR Code) e chaves Pix (CPF/CNPJ com dígito
  verificador, celular em +55…, aleatória em UUID). Cada item mostra o QR Code e o Pix "copia e
  cola" para conferir com o celular. O BR Code (`shared/kernel/pix.ts`) e o desenho do QR
  (`shared/infrastructure/qrcode-renderer.ts`) são compartilhados com o totem.
- O menu lateral do painel agrupa os itens (Geral / Totem) com títulos (`NavItem` com `heading`).
- **Imagens** (módulo `media`): o painel reduz a foto no navegador (até 2560 px, JPEG) e envia por
  server action (`_media/actions.ts`, limite 4,4 MB no `next.config`); o caso de uso `uploadImage`
  comprime com sharp (WebP, até 1920 px, gira pelo EXIF e tira metadados), reaproveita imagem igual
  da mesma igreja (`sha256`) e grava em `media`. O arquivo vai para a porta `MediaStorage`:
  `S3MediaStorage` (R2/MinIO/S3, escolhido por `S3_BUCKET`) ou `LocalDiskMediaStorage` (`.media/`,
  servido por `app/media/[...key]`). O banco guarda só `storage_key`; o endereço público sai de
  `mediaUrl(storage_key)`, injetado nas composition roots de `content` e `kiosk`. Chave:
  `<tenant_id>/<uuid>.webp`, conteúdo imutável (cache de 1 ano). Campo reutilizável: `ImageField`.
  Usos (todos opcionais; sem imagem o totem mostra o card colorido de sempre): foto da liderança,
  capa de item (`items.cover_media_id`: eventos, ministérios…), capa de culto
  (`schedules.cover_media_id`) e artes da tela de descanso (`standby_slides`, página `/descanso`).
  Arquivos órfãos (enviados e não salvos) ainda não são limpos.
- **Formato do totem**: `kiosk_settings.orientation` (`landscape` | `portrait`, uma linha por igreja,
  RLS por tenant; `tenants` só a plataforma escreve). A igreja escolhe em "Tela de descanso". O snapshot
  leva `tenant.orientation`; o `KioskApp` põe `data-orientation` na raiz e as telas usam as variantes
  Tailwind `horizontal:` / `vertical:` (`globals.css`). O snapshot traz largura e altura de cada imagem
  (`KioskImage`) e `kiosk-image.tsx` decide o encaixe: se a proporção da imagem difere até 1,25× da do
  espaço, preenche (`cover`); senão aparece inteira (`contain`) sobre o degradê do tema. Na tela de
  descanso, arte só preenche com formato quase igual ao da tela (1,04×) para não cortar texto; capa de
  evento/culto com outro formato divide a tela com o texto (lado a lado na horizontal, em cima na
  vertical). Slides do descanso: boas-vindas → próximo culto → eventos em destaque → artes.
- **Equipe** (módulo `team`, `/equipe`): responsável, administradores e plataforma gerenciam
  (`canManageTeam`); administradores só são alterados pelo responsável ou pela plataforma
  (`canManageMemberRole`); ninguém altera o próprio acesso. Adicionar por e-mail: conta existente
  entra direto; sem conta, cria usuário + `accounts` (credential) com senha provisória gerada no
  servidor e mostrada uma vez (não há envio de e-mail). Editor tem permissões por módulo
  (`member_module_permissions`: editar conteúdo / ver caixa de entrada); virar administrador apaga
  as permissões por módulo. A caixa de entrada repete a regra do editor na aplicação além da RLS.
- **Datas no painel** são a hora local da igreja (`tenants.timezone`): o formulário envia
  `YYYY-MM-DDTHH:MM` e o domínio converte com `shared/kernel/zoned-time.ts`.
- **ChurchScope** (`shared/kernel/church-scope.ts`: `tenantId`, `userId`, `platform`) é o contexto de banco dos repositórios do
  painel; o super admin roda com `platform` ligado (sem isso a RLS bloquearia no Neon).
- Rotas: área geral em `(admin)/admin/(geral)` (lista de igrejas, alterar senha); cada igreja tem
  layout próprio com navegação em `admin/igrejas/[slug]`.

## Plataforma (`/platform`)

- **Usuários** (módulo `users`, `/platform/usuarios`): lista com busca por nome ou e-mail (igrejas e papel de
  cada um), criar conta (senha definida ou provisória gerada e mostrada uma vez) com vínculo opcional a uma
  igreja, editar nome e e-mail, dar ou tirar super admin, redefinir senha (provisória; encerra as sessões),
  desativar/reativar e remover. Vínculos com igrejas: adicionar, trocar o papel (inclusive responsável) e remover.
- Regras nos casos de uso: ninguém altera o próprio acesso; a plataforma sempre mantém um super admin ativo;
  igreja nunca fica sem responsável (trocar papel, tirar vínculo ou remover a conta).
- **Conta desativada** (`users.disabled_at`): as sessões são apagadas e o hook
  `databaseHooks.session.create.before` do Better Auth recusa novo login (`ACCOUNT_DISABLED`).
