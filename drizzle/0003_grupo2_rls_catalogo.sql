-- Grupo 2: catálogo de tipos de módulo, versão de conteúdo, triggers e RLS.

-- Catálogo global de tipos de módulo (dado necessário para o sistema funcionar).
INSERT INTO public.module_types (key, name, description, default_config) VALUES
  ('page',       'Página de conteúdo', 'Seções de texto e imagem. Ex.: Nossa igreja, Fale conosco.', '{}'),
  ('people',     'Lista de pessoas',   'Fotos e apresentação. Ex.: Nossa liderança.', '{}'),
  ('schedule',   'Agenda recorrente',  'Dias e horários fixos. Ex.: Cultos.', '{}'),
  ('enrollable', 'Itens com inscrição','Itens com data, vagas e inscrição. Ex.: Eventos, Batismo, Escola da Palavra, Ministérios.', '{"allowEnrollment": true}'),
  ('directory',  'Busca com filtros',  'Lista pesquisável por bairro, dia e público. Ex.: Grupos de Vida.', '{}'),
  ('form',       'Formulário',         'Formulário enviado para a equipe. Ex.: Sou visitante, Pedidos de oração.', '{"allowAnonymous": false}'),
  ('qrcodes',    'QR Codes',           'Links e chaves exibidos como QR Code. Ex.: Dízimos e ofertas, Redes sociais.', '{}'),
  ('media',      'Mídia',              'Vídeos e relatos. Ex.: Testemunhos.', '{}')
ON CONFLICT (key) DO NOTHING;
--> statement-breakpoint

-- Incrementa tenants.content_version quando o conteúdo de uma igreja muda; o
-- totem compara essa versão para saber se precisa baixar um snapshot novo.
-- Liga app.is_platform só durante o UPDATE (tenants só aceita escrita da
-- plataforma) e restaura o valor anterior em seguida.
CREATE OR REPLACE FUNCTION app.bump_content_version() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  previous_platform text := current_setting('app.is_platform', true);
  affected_tenant uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.tenant_id ELSE NEW.tenant_id END;
BEGIN
  PERFORM set_config('app.is_platform', 'on', true);
  UPDATE public.tenants SET content_version = content_version + 1 WHERE id = affected_tenant;
  PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
  RETURN NULL;
END
$$;
--> statement-breakpoint

CREATE TRIGGER tenant_modules_bump_content_version
  AFTER INSERT OR UPDATE OR DELETE ON public.tenant_modules
  FOR EACH ROW EXECUTE FUNCTION app.bump_content_version();
--> statement-breakpoint

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['module_types', 'tenant_modules', 'member_module_permissions']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
      t || '_set_updated_at', t
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- tenant_modules: cada igreja só enxerga e altera os próprios módulos.
ALTER TABLE public.tenant_modules ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.tenant_modules FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_modules_isolation ON public.tenant_modules
  USING (tenant_id = app.current_tenant_id() OR app.is_platform())
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint

-- member_module_permissions: a igreja gerencia as permissões da sua equipe;
-- o usuário enxerga as próprias permissões.
ALTER TABLE public.member_module_permissions ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.member_module_permissions FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY member_module_permissions_isolation ON public.member_module_permissions
  USING (
    tenant_id = app.current_tenant_id()
    OR user_id = app.current_user_id()
    OR app.is_platform()
  )
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
