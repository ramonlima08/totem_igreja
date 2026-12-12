-- Grupo 1: funções de contexto multi-tenant, trigger de updated_at e RLS.
-- O contexto é definido por transação em src/db/tenant.ts (withTenant / withPlatform).

CREATE SCHEMA IF NOT EXISTS app;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.current_tenant_id() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.tenant_id', true), '')::uuid
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.current_user_id() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.user_id', true), '')::uuid
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.is_platform() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT coalesce(current_setting('app.is_platform', true), 'off') = 'on'
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION app.set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;
--> statement-breakpoint

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users', 'sessions', 'accounts', 'verifications', 'plans', 'tenants', 'tenant_members']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
      t || '_set_updated_at', t
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- tenant_members: cada igreja vê só a própria equipe; o usuário vê os próprios
-- vínculos (para escolher a igreja após o login); a plataforma vê tudo.
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.tenant_members FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_members_isolation ON public.tenant_members
  USING (
    tenant_id = app.current_tenant_id()
    OR user_id = app.current_user_id()
    OR app.is_platform()
  )
  WITH CHECK (
    tenant_id = app.current_tenant_id()
    OR app.is_platform()
  );
--> statement-breakpoint

-- tenants: a igreja lê só o próprio cadastro; criar/alterar é da plataforma.
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.tenants FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenants_read ON public.tenants FOR SELECT
  USING (
    id = app.current_tenant_id()
    OR app.is_platform()
    OR EXISTS (
      SELECT 1 FROM public.tenant_members m
      WHERE m.tenant_id = tenants.id AND m.user_id = app.current_user_id()
    )
  );
--> statement-breakpoint
CREATE POLICY tenants_write ON public.tenants FOR ALL
  USING (app.is_platform())
  WITH CHECK (app.is_platform());
