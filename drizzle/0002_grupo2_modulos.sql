CREATE TABLE "member_module_permissions" (
	"tenant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"tenant_module_id" uuid NOT NULL,
	"can_edit_content" boolean DEFAULT false NOT NULL,
	"can_view_inbox" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_module_permissions_tenant_id_user_id_tenant_module_id_pk" PRIMARY KEY("tenant_id","user_id","tenant_module_id")
);
--> statement-breakpoint
CREATE TABLE "module_types" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"default_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_modules" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"module_type" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"icon" text,
	"position" integer DEFAULT 0 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"form_schema" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_modules_tenant_slug_uq" UNIQUE("tenant_id","slug"),
	CONSTRAINT "tenant_modules_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "tenant_modules_slug_format" CHECK ("tenant_modules"."slug" ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$')
);
--> statement-breakpoint
ALTER TABLE "member_module_permissions" ADD CONSTRAINT "member_module_permissions_member_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."tenant_members"("tenant_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_module_permissions" ADD CONSTRAINT "member_module_permissions_module_fk" FOREIGN KEY ("tenant_id","tenant_module_id") REFERENCES "public"."tenant_modules"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_modules" ADD CONSTRAINT "tenant_modules_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_modules" ADD CONSTRAINT "tenant_modules_module_type_module_types_key_fk" FOREIGN KEY ("module_type") REFERENCES "public"."module_types"("key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_module_permissions_module_idx" ON "member_module_permissions" USING btree ("tenant_id","tenant_module_id");--> statement-breakpoint
CREATE INDEX "tenant_modules_tenant_position_idx" ON "tenant_modules" USING btree ("tenant_id","position");--> statement-breakpoint
CREATE INDEX "tenant_modules_module_type_idx" ON "tenant_modules" USING btree ("module_type");