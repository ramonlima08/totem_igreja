@AGENTS.md

# Totem Igreja

Leia `docs/arquitetura.md` antes de escrever código. Resumo das regras:

- Clean Architecture por módulo (`src/modules/<contexto>/{domain,application,infrastructure}`);
  dependências só apontam para dentro. Rotas em `src/app` são finas e chamam casos de uso.
- SOLID e Clean Code: um caso de uso por arquivo, portas (interfaces) pequenas,
  implementações injetadas na composition root (`modules/<contexto>/index.ts`).
- Multi-tenant no banco: `tenant_id` em toda tabela de igreja, filtro nos repositórios
  e RLS (`withTenant` + `app.current_tenant_id()`). Nunca consultar dado de igreja sem tenant.
- Banco: Postgres 18 + Drizzle. Schema em `src/db/schema/`, migrations em `drizzle/`.
  Triggers/RLS/functions em migrations SQL manuais. Nunca editar migration aplicada.
- Auth: Better Auth (`src/lib/auth.ts`).
- UI: Tailwind 4, tokens em `src/app/globals.css`, identidade ADVEC.
- Textos de interface e mensagens de erro em português do Brasil.
