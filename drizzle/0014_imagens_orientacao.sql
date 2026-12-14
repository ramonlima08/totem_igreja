CREATE TYPE "public"."kiosk_orientation" AS ENUM('landscape', 'portrait');--> statement-breakpoint
CREATE TABLE "kiosk_settings" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"orientation" "kiosk_orientation" DEFAULT 'landscape' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "schedules" ADD COLUMN "cover_media_id" uuid;--> statement-breakpoint
ALTER TABLE "kiosk_settings" ADD CONSTRAINT "kiosk_settings_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_cover_fk" FOREIGN KEY ("tenant_id","cover_media_id") REFERENCES "public"."media"("tenant_id","id") ON DELETE no action ON UPDATE no action;