-- Grupos 6 e 7: totem de origem do envio, limite de totens do plano, RLS e
-- auditoria por trigger.

-- Apagar o totem mantém os envios que ele fez (só device_id vira NULL).
ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_device_fk
  FOREIGN KEY (tenant_id, device_id) REFERENCES public.devices (tenant_id, id)
  ON DELETE SET NULL (device_id);
--> statement-breakpoint
CREATE INDEX submissions_device_idx ON public.submissions (tenant_id, device_id)
  WHERE device_id IS NOT NULL;
--> statement-breakpoint

-- Limite de totens do plano (plans.max_devices), contando os não revogados.
-- Trava por igreja (advisory lock) para dois cadastros simultâneos não passarem.
CREATE OR REPLACE FUNCTION app.check_device_limit() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  max_allowed integer;
  in_use integer;
BEGIN
  IF NEW.status = 'revoked'
     OR (TG_OP = 'UPDATE' AND OLD.status <> 'revoked' AND OLD.tenant_id = NEW.tenant_id) THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('devices:' || NEW.tenant_id::text, 0));

  SELECT p.max_devices INTO max_allowed
  FROM public.tenants t JOIN public.plans p ON p.id = t.plan_id
  WHERE t.id = NEW.tenant_id;

  SELECT count(*) INTO in_use
  FROM public.devices
  WHERE tenant_id = NEW.tenant_id AND status <> 'revoked' AND id <> NEW.id;

  IF max_allowed IS NOT NULL AND in_use >= max_allowed THEN
    RAISE EXCEPTION 'O plano desta igreja permite até % totem(ns).', max_allowed
      USING ERRCODE = 'TI003';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint

CREATE TRIGGER devices_check_limit
  BEFORE INSERT OR UPDATE OF status, tenant_id ON public.devices
  FOR EACH ROW EXECUTE FUNCTION app.check_device_limit();
--> statement-breakpoint

CREATE TRIGGER devices_set_updated_at
  BEFORE UPDATE ON public.devices FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
--> statement-breakpoint

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['devices', 'content_snapshots']
  LOOP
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
--> statement-breakpoint

-- ------------------------------------------------------------------ auditoria

-- Grava uma linha em audit_log por registro alterado.
-- Argumentos do trigger: colunas da chave do registro; com prefixo "-", colunas
-- ignoradas (mudança só nelas não gera registro, ex.: heartbeat do totem).
-- Colunas sensíveis são mascaradas como "***".
CREATE OR REPLACE FUNCTION app.audit_row() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  previous_platform text := current_setting('app.is_platform', true);
  masked constant text[] := ARRAY['secret_ciphertext', 'token_hash', 'pairing_code'];
  ignored text[] := ARRAY['updated_at'];
  key_columns text[] := ARRAY[]::text[];
  arg text;
  old_row jsonb;
  new_row jsonb;
  ref_row jsonb;
  changed text[];
  record_key jsonb := '{}'::jsonb;
  col text;
BEGIN
  FOREACH arg IN ARRAY TG_ARGV LOOP
    IF left(arg, 1) = '-' THEN
      ignored := ignored || substr(arg, 2);
    ELSE
      key_columns := key_columns || arg;
    END IF;
  END LOOP;

  IF TG_OP <> 'INSERT' THEN old_row := to_jsonb(OLD); END IF;
  IF TG_OP <> 'DELETE' THEN new_row := to_jsonb(NEW); END IF;

  IF TG_OP = 'UPDATE' THEN
    SELECT array_agg(n.key ORDER BY n.key) INTO changed
    FROM jsonb_each(new_row) n
    WHERE n.value IS DISTINCT FROM old_row -> n.key
      AND NOT n.key = ANY (ignored);
    IF changed IS NULL THEN
      RETURN NULL;
    END IF;
  END IF;

  ref_row := coalesce(new_row, old_row);
  FOREACH col IN ARRAY key_columns LOOP
    record_key := record_key || jsonb_build_object(col, ref_row -> col);
  END LOOP;

  FOREACH col IN ARRAY masked LOOP
    IF old_row ? col AND old_row ->> col IS NOT NULL THEN
      old_row := jsonb_set(old_row, ARRAY[col], '"***"');
    END IF;
    IF new_row ? col AND new_row ->> col IS NOT NULL THEN
      new_row := jsonb_set(new_row, ARRAY[col], '"***"');
    END IF;
  END LOOP;

  PERFORM set_config('app.is_platform', 'on', true);
  INSERT INTO public.audit_log
    (tenant_id, user_id, action, table_name, record_key, old_data, new_data, changed_fields, tx_id)
  VALUES (
    (ref_row ->> CASE WHEN TG_TABLE_NAME = 'tenants' THEN 'id' ELSE 'tenant_id' END)::uuid,
    app.current_user_id(),
    lower(TG_OP)::public.audit_action,
    TG_TABLE_NAME,
    record_key,
    old_row,
    new_row,
    changed,
    txid_current()
  );
  PERFORM set_config('app.is_platform', coalesce(previous_platform, 'off'), true);
  RETURN NULL;
END
$$;
--> statement-breakpoint

DO $$
DECLARE
  spec text[];
BEGIN
  -- tabela, argumentos do trigger (chave e "-colunas ignoradas")
  FOREACH spec SLICE 1 IN ARRAY ARRAY[
    ['tenants',                   'id,-content_version'],
    ['tenant_members',            'user_id'],
    ['member_module_permissions', 'user_id,tenant_module_id'],
    ['pix_keys',                  'id'],
    ['messaging_configs',         'tenant_id'],
    ['devices',                   'id,-last_seen_at,-app_version,-content_version,-outbox_size,-clock_drift_s']
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION app.audit_row(%s)',
      spec[1] || '_audit', spec[1],
      (SELECT string_agg(quote_literal(a), ', ') FROM unnest(string_to_array(spec[2], ',')) a)
    );
  END LOOP;
END
$$;
--> statement-breakpoint

-- Auditoria não se altera nem se apaga. Limpeza por prazo de retenção só com
-- SET LOCAL app.audit_purge = 'on' (rotina da plataforma).
CREATE OR REPLACE FUNCTION app.protect_audit_log() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND coalesce(current_setting('app.audit_purge', true), 'off') = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'O registro de auditoria não pode ser alterado nem apagado.'
    USING ERRCODE = 'insufficient_privilege';
END
$$;
--> statement-breakpoint

CREATE TRIGGER audit_log_protect
  BEFORE UPDATE OR DELETE ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION app.protect_audit_log();
--> statement-breakpoint

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.audit_log FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY audit_log_select ON public.audit_log FOR SELECT
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()));
--> statement-breakpoint
CREATE POLICY audit_log_insert ON public.audit_log FOR INSERT
  WITH CHECK (app.is_platform());
--> statement-breakpoint
CREATE POLICY audit_log_purge ON public.audit_log FOR DELETE
  USING (app.is_platform());
