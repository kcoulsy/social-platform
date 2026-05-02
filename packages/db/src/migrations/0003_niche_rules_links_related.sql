CREATE TABLE "niche_rule" (
	"id" serial PRIMARY KEY NOT NULL,
	"niche_id" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"title" text NOT NULL,
	"body" text
);
--> statement-breakpoint
CREATE TABLE "niche_link" (
	"id" serial PRIMARY KEY NOT NULL,
	"niche_id" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"label" text NOT NULL,
	"url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "niche_related" (
	"niche_id" text NOT NULL,
	"related_niche_id" text NOT NULL,
	CONSTRAINT "niche_related_pkey" PRIMARY KEY("niche_id","related_niche_id")
);
--> statement-breakpoint
ALTER TABLE "niche_rule" ADD CONSTRAINT "niche_rule_niche_id_niche_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."niche"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "niche_link" ADD CONSTRAINT "niche_link_niche_id_niche_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."niche"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "niche_related" ADD CONSTRAINT "niche_related_niche_id_niche_id_fk" FOREIGN KEY ("niche_id") REFERENCES "public"."niche"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "niche_related" ADD CONSTRAINT "niche_related_related_niche_id_niche_id_fk" FOREIGN KEY ("related_niche_id") REFERENCES "public"."niche"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "niche_rule_niche_pos_idx" ON "niche_rule" USING btree ("niche_id","position");
--> statement-breakpoint
CREATE INDEX "niche_link_niche_pos_idx" ON "niche_link" USING btree ("niche_id","position");
--> statement-breakpoint
CREATE INDEX "niche_related_niche_idx" ON "niche_related" USING btree ("niche_id");
