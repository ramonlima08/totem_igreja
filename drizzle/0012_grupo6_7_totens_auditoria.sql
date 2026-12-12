CREATE TYPE "public"."device_status" AS ENUM('pending', 'active', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."audit_action" AS ENUM('insert', 'update', 'delete');--> statement-breakpoint
CREATE TABLE "content_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"version" bigint NOT NULL,
	"manifest" jsonb NOT NULL,
	"media_list" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hash" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"built_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_snapshots_tenant_version_uq" UNIQUE("tenant_id","version"),
	CONSTRAINT "content_snapshots_hash_format" CHECK ("content_snapshots"."hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "content_snapshots_version_positive" CHECK ("content_snapshots"."version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "devices" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"location" text,
	"status" "device_status" DEFAULT 'pending' NOT NULL,
	"pairing_code" text,
	"pairing_expires_at" timestamp with time zone,
	"token_hash" text,
	"paired_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_seen_at" timestamp with time zone,
	"app_version" text,
	"content_version" bigint,
	"outbox_size" integer DEFAULT 0 NOT NULL,
	"clock_drift_s" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "devices_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "devices_pairing_code_format" CHECK ("devices"."pairing_code" IS NULL OR "devices"."pairing_code" ~ '^[A-Z0-9]{6,8}$'),
	CONSTRAINT "devices_pairing_shape" CHECK (("devices"."pairing_code" IS NULL) = ("devices"."pairing_expires_at" IS NULL)),
	CONSTRAINT "devices_token_hash_format" CHECK ("devices"."token_hash" IS NULL OR "devices"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "devices_status_shape" CHECK (("devices"."status" <> 'active' OR "devices"."token_hash" IS NOT NULL)
        AND ("devices"."status" <> 'revoked' OR ("devices"."token_hash" IS NULL AND "devices"."revoked_at" IS NOT NULL))),
	CONSTRAINT "devices_outbox_size_positive" CHECK ("devices"."outbox_size" >= 0)
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid,
	"user_id" uuid,
	"action" "audit_action" NOT NULL,
	"table_name" text NOT NULL,
	"record_key" jsonb NOT NULL,
	"old_data" jsonb,
	"new_data" jsonb,
	"changed_fields" text[],
	"tx_id" bigint NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "submissions" ADD COLUMN "device_id" uuid;--> statement-breakpoint
ALTER TABLE "content_snapshots" ADD CONSTRAINT "content_snapshots_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "devices_pairing_code_uq" ON "devices" USING btree ("pairing_code") WHERE "devices"."pairing_code" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "devices_token_hash_uq" ON "devices" USING btree ("token_hash") WHERE "devices"."token_hash" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "devices_tenant_last_seen_idx" ON "devices" USING btree ("tenant_id","last_seen_at");--> statement-breakpoint
CREATE INDEX "audit_log_tenant_at_idx" ON "audit_log" USING btree ("tenant_id","at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_log_record_idx" ON "audit_log" USING btree ("table_name","record_key");