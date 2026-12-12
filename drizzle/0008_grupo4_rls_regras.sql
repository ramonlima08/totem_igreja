-- Grupo 4: acesso à caixa de entrada por módulo, regras de inscrição, termos
-- imutáveis depois de publicados, updated_at e RLS.

-- O usuário logado pode ver a caixa de entrada deste módulo?
-- Dono e administrador veem tudo; editor só os módulos liberados em
-- member_module_permissions. Sem usuário (totem) = não.
CREATE OR REPLACE FUNCTION app.can_view_inbox(module_id uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_members m
    WHERE m.tenant_id = app.current_tenant_id()
      AND m.user_id = app.current_user_id()
      AND m.role IN ('owner', 'admin')
  ) OR EXISTS (
    SELECT 1 FROM public.member_module_permissions p
    WHERE p.tenant_id = app.current_tenant_id()
      AND p.user_id = app.current_user_id()
      AND p.tenant_module_id = module_id
      AND p.can_view_inbox
  )
$$;
--> statement-breakpoint

-- Regras de toda inscrição que chega:
--  * o termo aceito precisa estar publicado;
--  * inscrição em item: o item é do mesmo módulo, as inscrições estão abertas
--    e, com vagas limitadas, ainda há vaga. O item fica travado (FOR UPDATE)
--    durante a contagem, então dois totens não pegam a última vaga juntos.
-- SECURITY DEFINER + app.is_platform ligado só durante as consultas: o totem
-- não enxerga as inscrições pela RLS, mas a contagem de vagas precisa delas.
-- Linha de outra igreja passa direto e é barrada pela RLS logo depois.
CREATE OR REPLACE FUNCTION app.validate_submission() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  previous_platform text := current_setting('app.is_platform', true);
  it record;
  taken integer;
  terms_published timestamptz;
BEGIN
  IF NEW.tenant_id IS DISTINCT FROM app.current_tenant_id() AND NOT app.is_platform() THEN
    RETURN NEW;
  END IF;

  PERFORM set_config('app.is_platform', 'on', true);

  IF NEW.terms_version_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.terms_version_id IS DISTINCT FROM OLD.terms_version_id) THEN
    SELECT published_at INTO terms_published
    FROM public.terms_versions
    WHERE tenant_id = NEW.tenant_id AND id = NEW.terms_version_id;
    IF terms_published IS NULL THEN
      PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
      RAISE EXCEPTION 'O termo aceito ainda não foi publicado.' USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  IF NEW.item_id IS NOT NULL THEN
    SELECT tenant_module_id, capacity, enrollment_open, enrollment_until INTO it
    FROM public.items
    WHERE tenant_id = NEW.tenant_id AND id = NEW.item_id
    FOR UPDATE;

    IF FOUND AND it.tenant_module_id <> NEW.tenant_module_id THEN
      PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
      RAISE EXCEPTION 'O item não pertence a este módulo.' USING ERRCODE = 'check_violation';
    END IF;

    IF FOUND AND TG_OP = 'INSERT' AND (
      NOT it.enrollment_open
      OR it.enrollment_until < coalesce(least(NEW.client_created_at, now()), now())
    ) THEN
      PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
      RAISE EXCEPTION 'As inscrições para este item estão encerradas.'
        USING ERRCODE = 'TI002';
    END IF;

    IF FOUND AND it.capacity IS NOT NULL AND NEW.enrollment_status = 'confirmed'
       AND (TG_OP = 'INSERT' OR OLD.enrollment_status IS DISTINCT FROM 'confirmed'
            OR OLD.item_id IS DISTINCT FROM NEW.item_id) THEN
      SELECT count(*) INTO taken
      FROM public.submissions
      WHERE tenant_id = NEW.tenant_id AND item_id = NEW.item_id
        AND enrollment_status = 'confirmed' AND id <> NEW.id;
      IF taken >= it.capacity THEN
        PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
        RAISE EXCEPTION 'As vagas deste item estão esgotadas.' USING ERRCODE = 'TI001';
      END IF;
    END IF;
  END IF;

  PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
  RETURN NEW;
END
$$;
--> statement-breakpoint

CREATE TRIGGER submissions_validate
  BEFORE INSERT OR UPDATE OF item_id, enrollment_status, terms_version_id, tenant_module_id
  ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION app.validate_submission();
--> statement-breakpoint

-- Termo publicado não muda: o aceite de cada pessoa aponta para o texto exato.
-- Para alterar, publique uma nova versão.
CREATE OR REPLACE FUNCTION app.lock_published_terms() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.published_at IS NOT NULL AND (
    NEW.kind, NEW.version, NEW.title, NEW.body, NEW.published_at, NEW.tenant_id
  ) IS DISTINCT FROM (
    OLD.kind, OLD.version, OLD.title, OLD.body, OLD.published_at, OLD.tenant_id
  ) THEN
    RAISE EXCEPTION 'Termo publicado não pode ser alterado. Publique uma nova versão.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint

CREATE TRIGGER terms_versions_lock_published
  BEFORE UPDATE ON public.terms_versions
  FOR EACH ROW EXECUTE FUNCTION app.lock_published_terms();
--> statement-breakpoint

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['persons', 'terms_versions', 'submissions']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
      t || '_set_updated_at', t
    );
  END LOOP;

  FOREACH t IN ARRAY ARRAY['persons', 'terms_versions', 'submissions', 'submission_events']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY['persons', 'terms_versions']
  LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I '
      'USING (tenant_id = app.current_tenant_id() OR app.is_platform()) '
      'WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform())',
      t || '_isolation', t
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- submissions: o totem só envia; ler, tratar e apagar exige acesso à caixa de
-- entrada do módulo (ou modo plataforma).
CREATE POLICY submissions_insert ON public.submissions FOR INSERT
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint
CREATE POLICY submissions_select ON public.submissions FOR SELECT
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.can_view_inbox(tenant_module_id)));
--> statement-breakpoint
CREATE POLICY submissions_update ON public.submissions FOR UPDATE
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.can_view_inbox(tenant_module_id)))
  WITH CHECK (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.can_view_inbox(tenant_module_id)));
--> statement-breakpoint
CREATE POLICY submissions_delete ON public.submissions FOR DELETE
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.can_view_inbox(tenant_module_id)));
--> statement-breakpoint

-- submission_events: histórico só cresce (sem UPDATE/DELETE fora da plataforma);
-- quem vê a inscrição vê e escreve no histórico dela.
CREATE POLICY submission_events_select ON public.submission_events FOR SELECT
  USING (app.is_platform() OR (
    tenant_id = app.current_tenant_id()
    AND EXISTS (SELECT 1 FROM public.submissions s
                WHERE s.tenant_id = submission_events.tenant_id AND s.id = submission_events.submission_id)
  ));
--> statement-breakpoint
CREATE POLICY submission_events_insert ON public.submission_events FOR INSERT
  WITH CHECK (app.is_platform() OR (
    tenant_id = app.current_tenant_id()
    AND EXISTS (SELECT 1 FROM public.submissions s
                WHERE s.tenant_id = submission_events.tenant_id AND s.id = submission_events.submission_id)
  ));
--> statement-breakpoint
CREATE POLICY submission_events_platform ON public.submission_events
  USING (app.is_platform()) WITH CHECK (app.is_platform());
