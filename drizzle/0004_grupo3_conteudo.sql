CREATE TYPE "public"."content_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."offline_policy" AS ENUM('pre', 'block');--> statement-breakpoint
CREATE TYPE "public"."page_section_kind" AS ENUM('text', 'image', 'quote', 'values', 'contact');--> statement-breakpoint
CREATE TYPE "public"."pix_key_type" AS ENUM('cpf', 'cnpj', 'email', 'phone', 'random');--> statement-breakpoint
CREATE TYPE "public"."qr_link_kind" AS ENUM('instagram', 'youtube', 'facebook', 'tiktok', 'whatsapp', 'site', 'phone', 'email', 'other');--> statement-breakpoint
CREATE TYPE "public"."testimony_kind" AS ENUM('video', 'text');--> statement-breakpoint
CREATE TABLE "item_sessions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"weekday" smallint,
	"starts_on" date,
	"start_time" time NOT NULL,
	"end_time" time,
	"room" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_sessions_weekday_range" CHECK ("item_sessions"."weekday" IS NULL OR "item_sessions"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "item_sessions_when" CHECK ("item_sessions"."weekday" IS NOT NULL OR "item_sessions"."starts_on" IS NOT NULL),
	CONSTRAINT "item_sessions_time_order" CHECK ("item_sessions"."end_time" IS NULL OR "item_sessions"."end_time" > "item_sessions"."start_time")
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"description" text,
	"cover_media_id" uuid,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"location" text,
	"enrollment_open" boolean DEFAULT false NOT NULL,
	"enrollment_until" timestamp with time zone,
	"capacity" integer,
	"offline_policy" "offline_policy" DEFAULT 'pre' NOT NULL,
	"form_schema" jsonb,
	"extra" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"show_in_standby" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"publish_from" timestamp with time zone,
	"publish_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "items_capacity_positive" CHECK ("items"."capacity" IS NULL OR "items"."capacity" > 0),
	CONSTRAINT "items_period_order" CHECK ("items"."ends_at" IS NULL OR "items"."starts_at" IS NULL OR "items"."ends_at" >= "items"."starts_at"),
	CONSTRAINT "items_publish_window" CHECK ("items"."publish_until" IS NULL OR "items"."publish_from" IS NULL OR "items"."publish_until" > "items"."publish_from")
);
--> statement-breakpoint
CREATE TABLE "life_groups" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"name" text NOT NULL,
	"neighborhood_id" uuid,
	"address" text,
	"lat" numeric(9, 6),
	"lng" numeric(9, 6),
	"weekday" smallint NOT NULL,
	"start_time" time NOT NULL,
	"audience" text,
	"host_name" text,
	"photo_media_id" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "life_groups_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "life_groups_weekday_range" CHECK ("life_groups"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "life_groups_lat_range" CHECK ("life_groups"."lat" IS NULL OR "life_groups"."lat" BETWEEN -90 AND 90),
	CONSTRAINT "life_groups_lng_range" CHECK ("life_groups"."lng" IS NULL OR "life_groups"."lng" BETWEEN -180 AND 180)
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"original_name" text,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"duration_s" numeric(8, 2),
	"sha256" text NOT NULL,
	"alt_text" text,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "media_storage_key_uq" UNIQUE("storage_key"),
	CONSTRAINT "media_size_positive" CHECK ("media"."size_bytes" > 0),
	CONSTRAINT "media_sha256_format" CHECK ("media"."sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "neighborhoods" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "neighborhoods_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "neighborhoods_tenant_city_name_uq" UNIQUE("tenant_id","city","name")
);
--> statement-breakpoint
CREATE TABLE "page_sections" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"kind" "page_section_kind" DEFAULT 'text' NOT NULL,
	"title" text,
	"body" text,
	"media_id" uuid,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"publish_from" timestamp with time zone,
	"publish_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "page_sections_publish_window" CHECK ("page_sections"."publish_until" IS NULL OR "page_sections"."publish_from" IS NULL OR "page_sections"."publish_until" > "page_sections"."publish_from")
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"name" text NOT NULL,
	"role_title" text,
	"bio" text,
	"photo_media_id" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pix_keys" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"label" text NOT NULL,
	"key_type" "pix_key_type" NOT NULL,
	"key_value" text NOT NULL,
	"receiver_name" text NOT NULL,
	"receiver_city" text NOT NULL,
	"description" text,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pix_keys_receiver_name_len" CHECK (char_length("pix_keys"."receiver_name") BETWEEN 1 AND 25),
	CONSTRAINT "pix_keys_receiver_city_len" CHECK (char_length("pix_keys"."receiver_city") BETWEEN 1 AND 15),
	CONSTRAINT "pix_keys_key_value_len" CHECK (char_length("pix_keys"."key_value") BETWEEN 1 AND 77)
);
--> statement-breakpoint
CREATE TABLE "qr_links" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"label" text NOT NULL,
	"kind" "qr_link_kind" NOT NULL,
	"value" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"title" text NOT NULL,
	"weekday" smallint NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time,
	"location" text,
	"description" text,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedules_weekday_range" CHECK ("schedules"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "schedules_time_order" CHECK ("schedules"."end_time" IS NULL OR "schedules"."end_time" > "schedules"."start_time")
);
--> statement-breakpoint
CREATE TABLE "standby_slides" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"title" text NOT NULL,
	"media_id" uuid NOT NULL,
	"duration_s" smallint DEFAULT 10 NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"publish_from" timestamp with time zone,
	"publish_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "standby_slides_duration_range" CHECK ("standby_slides"."duration_s" BETWEEN 3 AND 120),
	CONSTRAINT "standby_slides_publish_window" CHECK ("standby_slides"."publish_until" IS NULL OR "standby_slides"."publish_from" IS NULL OR "standby_slides"."publish_until" > "standby_slides"."publish_from")
);
--> statement-breakpoint
CREATE TABLE "testimonies" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"title" text NOT NULL,
	"person_name" text,
	"kind" "testimony_kind" NOT NULL,
	"media_id" uuid,
	"body" text,
	"image_consent_media_id" uuid,
	"consent_signed_at" timestamp with time zone,
	"position" integer DEFAULT 0 NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"publish_from" timestamp with time zone,
	"publish_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "testimonies_kind_content" CHECK (("testimonies"."kind" = 'video' AND "testimonies"."media_id" IS NOT NULL) OR ("testimonies"."kind" = 'text' AND "testimonies"."body" IS NOT NULL)),
	CONSTRAINT "testimonies_consent_to_publish" CHECK ("testimonies"."status" <> 'published' OR "testimonies"."consent_signed_at" IS NOT NULL),
	CONSTRAINT "testimonies_publish_window" CHECK ("testimonies"."publish_until" IS NULL OR "testimonies"."publish_from" IS NULL OR "testimonies"."publish_until" > "testimonies"."publish_from")
);
--> statement-breakpoint
ALTER TABLE "item_sessions" ADD CONSTRAINT "item_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_sessions" ADD CONSTRAINT "item_sessions_item_fk" FOREIGN KEY ("tenant_id","item_id") REFERENCES "public"."items"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_cover_fk" FOREIGN KEY ("tenant_id","cover_media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_groups" ADD CONSTRAINT "life_groups_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_groups" ADD CONSTRAINT "life_groups_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_groups" ADD CONSTRAINT "life_groups_neighborhood_fk" FOREIGN KEY ("tenant_id","neighborhood_id") REFERENCES "public"."neighborhoods"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_groups" ADD CONSTRAINT "life_groups_photo_fk" FOREIGN KEY ("tenant_id","photo_media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "neighborhoods" ADD CONSTRAINT "neighborhoods_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "page_sections" ADD CONSTRAINT "page_sections_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "page_sections" ADD CONSTRAINT "page_sections_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "page_sections" ADD CONSTRAINT "page_sections_media_fk" FOREIGN KEY ("tenant_id","media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_photo_fk" FOREIGN KEY ("tenant_id","photo_media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pix_keys" ADD CONSTRAINT "pix_keys_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pix_keys" ADD CONSTRAINT "pix_keys_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pix_keys" ADD CONSTRAINT "pix_keys_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_links" ADD CONSTRAINT "qr_links_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qr_links" ADD CONSTRAINT "qr_links_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "standby_slides" ADD CONSTRAINT "standby_slides_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "standby_slides" ADD CONSTRAINT "standby_slides_media_fk" FOREIGN KEY ("tenant_id","media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "testimonies" ADD CONSTRAINT "testimonies_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "testimonies" ADD CONSTRAINT "testimonies_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "testimonies" ADD CONSTRAINT "testimonies_media_fk" FOREIGN KEY ("tenant_id","media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "testimonies" ADD CONSTRAINT "testimonies_consent_fk" FOREIGN KEY ("tenant_id","image_consent_media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_sessions_item_idx" ON "item_sessions" USING btree ("tenant_id","item_id");--> statement-breakpoint
CREATE INDEX "items_module_position_idx" ON "items" USING btree ("tenant_id","tenant_module_id","position");--> statement-breakpoint
CREATE INDEX "items_standby_idx" ON "items" USING btree ("tenant_id","starts_at") WHERE "items"."show_in_standby" AND "items"."status" = 'published';--> statement-breakpoint
CREATE INDEX "life_groups_filter_idx" ON "life_groups" USING btree ("tenant_id","neighborhood_id","weekday");--> statement-breakpoint
CREATE INDEX "media_tenant_sha256_idx" ON "media" USING btree ("tenant_id","sha256");--> statement-breakpoint
CREATE INDEX "page_sections_module_position_idx" ON "page_sections" USING btree ("tenant_id","tenant_module_id","position");--> statement-breakpoint
CREATE INDEX "people_module_position_idx" ON "people" USING btree ("tenant_id","tenant_module_id","position");--> statement-breakpoint
CREATE INDEX "pix_keys_module_position_idx" ON "pix_keys" USING btree ("tenant_id","tenant_module_id","position");--> statement-breakpoint
CREATE INDEX "qr_links_module_position_idx" ON "qr_links" USING btree ("tenant_id","tenant_module_id","position");--> statement-breakpoint
CREATE INDEX "schedules_module_weekday_idx" ON "schedules" USING btree ("tenant_id","tenant_module_id","weekday","start_time");--> statement-breakpoint
CREATE INDEX "standby_slides_tenant_position_idx" ON "standby_slides" USING btree ("tenant_id","position");--> statement-breakpoint
CREATE INDEX "testimonies_module_position_idx" ON "testimonies" USING btree ("tenant_id","tenant_module_id","position");