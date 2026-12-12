CREATE TYPE "public"."messaging_provider" AS ENUM('evolution', 'meta');--> statement-breakpoint
CREATE TYPE "public"."notification_channel" AS ENUM('whatsapp', 'email');--> statement-breakpoint
CREATE TYPE "public"."outbox_status" AS ENUM('pending', 'sending', 'sent', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE "contacts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"whatsapp_e164" text,
	"email" text,
	"user_id" uuid,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contacts_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "contacts_whatsapp_format" CHECK ("contacts"."whatsapp_e164" IS NULL OR "contacts"."whatsapp_e164" ~ '^\+[1-9][0-9]{7,14}$'),
	CONSTRAINT "contacts_has_channel" CHECK ("contacts"."whatsapp_e164" IS NOT NULL OR "contacts"."email" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "message_templates" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid,
	"event_key" text NOT NULL,
	"channel" "notification_channel" DEFAULT 'whatsapp' NOT NULL,
	"subject" text,
	"body" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_templates_scope_uq" UNIQUE NULLS NOT DISTINCT("tenant_id","event_key","channel"),
	CONSTRAINT "message_templates_event_key_format" CHECK ("message_templates"."event_key" ~ '^[a-z]+(\.[a-z_]+)+$')
);
--> statement-breakpoint
CREATE TABLE "messaging_configs" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"provider" "messaging_provider" DEFAULT 'evolution' NOT NULL,
	"base_url" text,
	"instance_name" text NOT NULL,
	"sender_number" text,
	"secret_ciphertext" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "messaging_configs_sender_format" CHECK ("messaging_configs"."sender_number" IS NULL OR "messaging_configs"."sender_number" ~ '^\+[1-9][0-9]{7,14}$'),
	CONSTRAINT "messaging_configs_evolution_url" CHECK ("messaging_configs"."provider" <> 'evolution' OR "messaging_configs"."base_url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "notification_outbox" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"submission_id" uuid,
	"contact_id" uuid,
	"channel" "notification_channel" NOT NULL,
	"to_address" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "outbox_status" DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_at" timestamp with time zone,
	"provider" "messaging_provider",
	"provider_message_id" text,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_outbox_attempts_positive" CHECK ("notification_outbox"."attempts" >= 0),
	CONSTRAINT "notification_outbox_sent_shape" CHECK (("notification_outbox"."status" = 'sent') = ("notification_outbox"."sent_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "notification_routes" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"item_id" uuid,
	"life_group_id" uuid,
	"contact_id" uuid NOT NULL,
	"channel" "notification_channel" DEFAULT 'whatsapp' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_routes_scope_uq" UNIQUE NULLS NOT DISTINCT("tenant_id","tenant_module_id","item_id","life_group_id","contact_id","channel"),
	CONSTRAINT "notification_routes_single_scope" CHECK ("notification_routes"."item_id" IS NULL OR "notification_routes"."life_group_id" IS NULL)
);
--> statement-breakpoint
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_templates" ADD CONSTRAINT "message_templates_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messaging_configs" ADD CONSTRAINT "messaging_configs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messaging_configs" ADD CONSTRAINT "messaging_configs_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_submission_fk" FOREIGN KEY ("tenant_id","submission_id") REFERENCES "public"."submissions"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_routes" ADD CONSTRAINT "notification_routes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_routes" ADD CONSTRAINT "notification_routes_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_routes" ADD CONSTRAINT "notification_routes_item_fk" FOREIGN KEY ("tenant_id","item_id") REFERENCES "public"."items"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_routes" ADD CONSTRAINT "notification_routes_life_group_fk" FOREIGN KEY ("tenant_id","life_group_id") REFERENCES "public"."life_groups"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_routes" ADD CONSTRAINT "notification_routes_contact_fk" FOREIGN KEY ("tenant_id","contact_id") REFERENCES "public"."contacts"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "contacts_tenant_whatsapp_uq" ON "contacts" USING btree ("tenant_id","whatsapp_e164") WHERE "contacts"."whatsapp_e164" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_outbox_dedup_uq" ON "notification_outbox" USING btree ("submission_id","contact_id","channel") WHERE "notification_outbox"."submission_id" IS NOT NULL AND "notification_outbox"."contact_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "notification_outbox_due_idx" ON "notification_outbox" USING btree ("next_attempt_at") WHERE "notification_outbox"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "notification_outbox_stuck_idx" ON "notification_outbox" USING btree ("locked_at") WHERE "notification_outbox"."status" = 'sending';--> statement-breakpoint
CREATE INDEX "notification_outbox_tenant_created_idx" ON "notification_outbox" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "notification_routes_module_idx" ON "notification_routes" USING btree ("tenant_id","tenant_module_id");