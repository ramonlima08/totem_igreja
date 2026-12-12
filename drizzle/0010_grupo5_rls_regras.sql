-- Grupo 5: FK do líder na fila, escopo das rotas, modelos padrão, updated_at e RLS.

-- O usuário logado é dono ou administrador da igreja atual?
CREATE OR REPLACE FUNCTION app.is_tenant_admin() RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_members m
    WHERE m.tenant_id = app.current_tenant_id()
      AND m.user_id = app.current_user_id()
      AND m.role IN ('owner', 'admin')
  )
$$;
--> statement-breakpoint

-- Apagar o líder mantém o histórico de envios: só contact_id vira NULL
-- (SET NULL com lista de colunas, Postgres 15+; o Drizzle não gera essa forma).
ALTER TABLE public.notification_outbox
  ADD CONSTRAINT notification_outbox_contact_fk
  FOREIGN KEY (tenant_id, contact_id) REFERENCES public.contacts (tenant_id, id)
  ON DELETE SET NULL (contact_id);
--> statement-breakpoint
CREATE INDEX notification_outbox_contact_idx ON public.notification_outbox (tenant_id, contact_id)
  WHERE contact_id IS NOT NULL;
--> statement-breakpoint

-- Rota de item/grupo de vida precisa ser do mesmo módulo da rota.
CREATE OR REPLACE FUNCTION app.check_route_scope() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  owner_module uuid;
BEGIN
  IF NEW.item_id IS NOT NULL THEN
    SELECT tenant_module_id INTO owner_module FROM public.items
    WHERE tenant_id = NEW.tenant_id AND id = NEW.item_id;
  ELSIF NEW.life_group_id IS NOT NULL THEN
    SELECT tenant_module_id INTO owner_module FROM public.life_groups
    WHERE tenant_id = NEW.tenant_id AND id = NEW.life_group_id;
  ELSE
    RETURN NEW;
  END IF;

  IF owner_module IS DISTINCT FROM NEW.tenant_module_id THEN
    RAISE EXCEPTION 'O item ou grupo escolhido não pertence a este módulo.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint

CREATE TRIGGER notification_routes_check_scope
  BEFORE INSERT OR UPDATE OF tenant_module_id, item_id, life_group_id ON public.notification_routes
  FOR EACH ROW EXECUTE FUNCTION app.check_route_scope();
--> statement-breakpoint

-- Modelos padrão da plataforma (a igreja pode criar o seu com a mesma chave).
-- Variáveis: {{igreja}}, {{modulo}}, {{item}}, {{nome}}, {{telefone}}, {{dados}}.
INSERT INTO public.message_templates (tenant_id, event_key, channel, body) VALUES
  (NULL, 'submission.visitor', 'whatsapp',
   E'👋 *Novo visitante* — {{igreja}}\n\n*Nome:* {{nome}}\n*Telefone:* {{telefone}}\n\n{{dados}}\n\nEntre em contato para dar as boas-vindas!'),
  (NULL, 'submission.prayer', 'whatsapp',
   E'🙏 *Novo pedido de oração* — {{igreja}}\n\n*De:* {{nome}}\n*Telefone:* {{telefone}}\n\n{{dados}}'),
  (NULL, 'submission.enrollment', 'whatsapp',
   E'📝 *Nova inscrição em {{item}}* — {{igreja}}\n\n*Nome:* {{nome}}\n*Telefone:* {{telefone}}\n\n{{dados}}\n\nEntre em contato para confirmar os próximos passos.'),
  (NULL, 'submission.volunteer', 'whatsapp',
   E'🙌 *Novo voluntário para {{modulo}}* — {{igreja}}\n\n*Nome:* {{nome}}\n*Telefone:* {{telefone}}\n\n{{dados}}'),
  (NULL, 'submission.contact', 'whatsapp',
   E'💬 *Nova mensagem em {{modulo}}* — {{igreja}}\n\n*Nome:* {{nome}}\n*Telefone:* {{telefone}}\n\n{{dados}}')
ON CONFLICT ON CONSTRAINT message_templates_scope_uq DO NOTHING;
--> statement-breakpoint

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'contacts', 'notification_routes', 'messaging_configs', 'message_templates', 'notification_outbox'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.set_updated_at()',
      t || '_set_updated_at', t
    );
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY['contacts', 'notification_routes']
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

-- messaging_configs: guarda a credencial do WhatsApp; só dono/admin e a plataforma.
CREATE POLICY messaging_configs_admin ON public.messaging_configs
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()))
  WITH CHECK (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()));
--> statement-breakpoint

-- message_templates: todos leem os padrões (tenant_id nulo) e os da própria
-- igreja; só a plataforma altera os padrões.
CREATE POLICY message_templates_read ON public.message_templates FOR SELECT
  USING (tenant_id IS NULL OR tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint
CREATE POLICY message_templates_insert ON public.message_templates FOR INSERT
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint
CREATE POLICY message_templates_update ON public.message_templates FOR UPDATE
  USING (tenant_id = app.current_tenant_id() OR app.is_platform())
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint
CREATE POLICY message_templates_delete ON public.message_templates FOR DELETE
  USING (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint

-- notification_outbox: o servidor enfileira no contexto da igreja (junto com a
-- inscrição); o worker processa em modo plataforma; dono/admin acompanham.
CREATE POLICY notification_outbox_insert ON public.notification_outbox FOR INSERT
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
--> statement-breakpoint
CREATE POLICY notification_outbox_select ON public.notification_outbox FOR SELECT
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()));
--> statement-breakpoint
CREATE POLICY notification_outbox_update ON public.notification_outbox FOR UPDATE
  USING (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()))
  WITH CHECK (app.is_platform() OR (tenant_id = app.current_tenant_id() AND app.is_tenant_admin()));
--> statement-breakpoint
CREATE POLICY notification_outbox_delete ON public.notification_outbox FOR DELETE
  USING (app.is_platform());
