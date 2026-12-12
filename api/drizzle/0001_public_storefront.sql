-- Public storefront schema additions.
-- Additive only: existing admin product CRUD and legacy order columns are preserved.
-- Run with: npm run migrate:public (or apply this file with psql).

ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "original_price" integer;
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "description" text;
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "slug" text;
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "featured" boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "created_at" timestamp DEFAULT now();
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "product_slug_unique" ON "product" ("slug") WHERE "slug" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_public_listing_idx" ON "product" ("status", "category");
--> statement-breakpoint

ALTER TABLE "customer" ADD COLUMN IF NOT EXISTS "city" text;
--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN IF NOT EXISTS "state" text;
--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN IF NOT EXISTS "pincode" text;
--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN IF NOT EXISTS "created_at" timestamp DEFAULT now();
--> statement-breakpoint

ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "subtotal" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "discount" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "tax" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "total" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_name" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_email" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_mobile" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_address" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_city" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_state" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_pincode" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipping_gender" text;
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "idempotency_key" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "order_idempotency_key_unique" ON "order" ("idempotency_key") WHERE "idempotency_key" IS NOT NULL;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cart" (
    "id" serial PRIMARY KEY NOT NULL,
    "token" text NOT NULL,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now(),
    CONSTRAINT "cart_token_unique" UNIQUE("token")
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cart_item" (
    "id" serial PRIMARY KEY NOT NULL,
    "cart_id" integer NOT NULL,
    "product_id" integer NOT NULL,
    "qty" integer NOT NULL DEFAULT 1,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now(),
    CONSTRAINT "cart_item_qty_positive" CHECK ("qty" > 0),
    CONSTRAINT "cart_item_cart_id_cart_id_fk" FOREIGN KEY ("cart_id") REFERENCES "public"."cart"("id") ON DELETE cascade ON UPDATE no action,
    CONSTRAINT "cart_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cart_item_cart_product_unique" ON "cart_item" ("cart_id", "product_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cart_item_cart_id_idx" ON "cart_item" ("cart_id");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "order_item" (
    "id" serial PRIMARY KEY NOT NULL,
    "order_id" integer NOT NULL,
    "product_id" integer,
    "product_name" text NOT NULL,
    "product_image" text,
    "unit_price" integer NOT NULL,
    "original_price" integer,
    "qty" integer NOT NULL,
    "line_total" integer NOT NULL,
    "created_at" timestamp DEFAULT now(),
    CONSTRAINT "order_item_qty_positive" CHECK ("qty" > 0),
    CONSTRAINT "order_item_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE cascade ON UPDATE no action,
    CONSTRAINT "order_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE set null ON UPDATE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_item_order_id_idx" ON "order_item" ("order_id");
