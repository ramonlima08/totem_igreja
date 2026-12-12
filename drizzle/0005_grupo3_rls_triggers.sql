-- Grupo 3: tipo de módulo coerente, versão de conteúdo, updated_at e RLS.

-- Garante que o conteúdo foi criado num módulo do tipo certo
-- (ex.: um item com inscrição só entra num módulo "enrollable").
-- O tipo esperado vem no argumento do trigger.
CREATE OR REPLACE FUNCTION app.check_module_type() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  expected text := TG_ARGV[0];
  actual text;
BEGIN
  SELECT module_type INTO actual
  FROM public.tenant_modules
  WHERE tenant_id = NEW.tenant_id AND id = NEW.tenant_module_id;

  IF actual IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'Este conteúdo precisa estar num módulo do tipo "%" (o módulo informado é "%").',
      expected, coalesce(actual, 'inexistente')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint

DO $$
DECLARE
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY ARRAY[
    ['page_sections', 'page'],
    ['people',        'people'],
    ['schedules',     'schedule'],
    ['items',         'enrollable'],
    ['life_groups',   'directory'],
    ['testimonies',   'media'],
    ['qr_links',      'qrcodes'],
    ['pix_keys',      'qrcodes']
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE OF tenant_id, tenant_module_id ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION app.check_module_type(%L)',
      pair[1] || '_check_module_type', pair[1], pair[2]
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- Conteúdo exibido no totem: qualquer mudança incrementa tenants.content_version.
-- media fica de fora: um arquivo só aparece no totem quando algum conteúdo o usa.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'page_sections', 'people', 'schedules', 'items', 'item_sessions', 'neighborhoods',
    'life_groups', 'testimonies', 'qr_links', 'pix_keys', 'standby_slides'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION app.bump_content_version()',
      t || '_bump_content_version', t
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- updated_at e isolamento por igreja em todas as tabelas do grupo.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'media', 'page_sections', 'people', 'schedules', 'items', 'item_sessions', 'neighborhoods',
    'life_groups', 'testimonies', 'qr_links', 'pix_keys', 'standby_slides'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
      t || '_set_updated_at', t
    );
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I '
      'USING (tenant_id = app.current_tenant_id() OR app.is_platform()) '
      'WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform())',
      t || '_isolation', t
    );
  END LOOP;
END
$$;
