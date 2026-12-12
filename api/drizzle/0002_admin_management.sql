-- Admin user and order management additions.
-- Additive only: no existing columns, rows or relationships are removed.
-- Run with: npm run migrate:admin (or apply this file with psql).

ALTER TABLE "customer" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_admin_listing_idx" ON "customer" ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_admin_listing_idx" ON "order" ("status", "created_id");
