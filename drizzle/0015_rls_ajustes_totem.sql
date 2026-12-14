-- Ajustes do totem: updated_at, versão de conteúdo e isolamento por igreja.
CREATE TRIGGER kiosk_settings_set_updated_at BEFORE UPDATE ON public.kiosk_settings
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER kiosk_settings_bump_content_version AFTER INSERT OR UPDATE OR DELETE ON public.kiosk_settings
  FOR EACH ROW EXECUTE FUNCTION app.bump_content_version();
--> statement-breakpoint
ALTER TABLE public.kiosk_settings ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.kiosk_settings FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY kiosk_settings_isolation ON public.kiosk_settings
  USING (tenant_id = app.current_tenant_id() OR app.is_platform())
  WITH CHECK (tenant_id = app.current_tenant_id() OR app.is_platform());
