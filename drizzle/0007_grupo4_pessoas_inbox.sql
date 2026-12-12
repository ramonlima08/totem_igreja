CREATE TYPE "public"."enrollment_status" AS ENUM('confirmed', 'waitlist', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."submission_event_type" AS ENUM('status_changed', 'assigned', 'note', 'notified');--> statement-breakpoint
CREATE TYPE "public"."submission_kind" AS ENUM('visitor', 'prayer', 'enrollment', 'volunteer', 'contact');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('new', 'in_progress', 'done', 'archived');--> statement-breakpoint
CREATE TYPE "public"."terms_kind" AS ENUM('privacy', 'image_use');--> statement-breakpoint
CREATE TABLE "persons" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone_e164" text,
	"email" text,
	"neighborhood" text,
	"birth_date" date,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "persons_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "persons_phone_format" CHECK ("persons"."phone_e164" IS NULL OR "persons"."phone_e164" ~ '^\+[1-9][0-9]{7,14}$')
);
--> statement-breakpoint
CREATE TABLE "submission_events" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"user_id" uuid,
	"type" "submission_event_type" NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"kind" "submission_kind" NOT NULL,
	"item_id" uuid,
	"life_group_id" uuid,
	"person_id" uuid,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_anonymous" boolean DEFAULT false NOT NULL,
	"status" "submission_status" DEFAULT 'new' NOT NULL,
	"enrollment_status" "enrollment_status",
	"terms_version_id" uuid,
	"consent_at" timestamp with time zone,
	"assigned_to" uuid,
	"client_created_at" timestamp with time zone,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissions_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "submissions_enrollment_shape" CHECK (("submissions"."kind" = 'enrollment') = ("submissions"."item_id" IS NOT NULL AND "submissions"."enrollment_status" IS NOT NULL)),
	CONSTRAINT "submissions_consent_shape" CHECK ("submissions"."terms_version_id" IS NULL OR "submissions"."consent_at" IS NOT NULL),
	CONSTRAINT "submissions_anonymous_shape" CHECK (NOT "submissions"."is_anonymous" OR "submissions"."person_id" IS NULL)
);
--> statement-breakpoint
CREATE TABLE "terms_versions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" "terms_kind" NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "terms_versions_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "terms_versions_tenant_kind_version_uq" UNIQUE("tenant_id","kind","version"),
	CONSTRAINT "terms_versions_version_positive" CHECK ("terms_versions"."version" > 0)
);
--> statement-breakpoint
ALTER TABLE "persons" ADD CONSTRAINT "persons_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_events" ADD CONSTRAINT "submission_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_events" ADD CONSTRAINT "submission_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_events" ADD CONSTRAINT "submission_events_submission_fk" FOREIGN KEY ("tenant_id","submission_id") REFERENCES "public"."submissions"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_item_fk" FOREIGN KEY ("tenant_id","item_id") REFERENCES "public"."items"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_life_group_fk" FOREIGN KEY ("tenant_id","life_group_id") REFERENCES "public"."life_groups"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_person_fk" FOREIGN KEY ("tenant_id","person_id") REFERENCES "public"."persons"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_terms_fk" FOREIGN KEY ("tenant_id","terms_version_id") REFERENCES "public"."terms_versions"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "terms_versions" ADD CONSTRAINT "terms_versions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "persons_tenant_phone_uq" ON "persons" USING btree ("tenant_id","phone_e164") WHERE "persons"."phone_e164" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "persons_tenant_name_idx" ON "persons" USING btree ("tenant_id","name");--> statement-breakpoint
CREATE INDEX "submission_events_submission_idx" ON "submission_events" USING btree ("tenant_id","submission_id","created_at");--> statement-breakpoint
CREATE INDEX "submissions_inbox_idx" ON "submissions" USING btree ("tenant_id","tenant_module_id","received_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "submissions_status_idx" ON "submissions" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "submissions_item_idx" ON "submissions" USING btree ("tenant_id","item_id","enrollment_status") WHERE "submissions"."item_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "submissions_person_idx" ON "submissions" USING btree ("tenant_id","person_id") WHERE "submissions"."person_id" IS NOT NULL;