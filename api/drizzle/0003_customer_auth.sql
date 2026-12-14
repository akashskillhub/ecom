-- Customer email OTP authentication and durable sessions.
-- Additive only: existing customer, order and admin functionality is preserved.
-- Run with: npm run migrate:customer-auth (or apply this file with psql).

-- The legacy plain-text OTP columns are no longer used. Clear any codes that
-- were left behind by the previous prototype implementation.
UPDATE "customer" SET "otp" = NULL, "otp_expiry" = NULL WHERE "otp" IS NOT NULL;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "customer_otp" (
    "id" serial PRIMARY KEY NOT NULL,
    "customer_id" integer NOT NULL,
    "email" text NOT NULL,
    "purpose" text NOT NULL DEFAULT 'login',
    "otp_hash" text NOT NULL,
    "attempts" integer NOT NULL DEFAULT 0,
    "max_attempts" integer NOT NULL DEFAULT 5,
    "expires_at" timestamp NOT NULL,
    "verified_at" timestamp,
    "invalidated_at" timestamp,
    "created_at" timestamp DEFAULT now(),
    CONSTRAINT "customer_otp_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_otp_lookup_idx" ON "customer_otp" ("customer_id", "purpose", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_otp_email_idx" ON "customer_otp" ("email", "purpose", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_otp_expiry_idx" ON "customer_otp" ("expires_at");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "customer_session" (
    "id" serial PRIMARY KEY NOT NULL,
    "customer_id" integer NOT NULL,
    "refresh_token_hash" text NOT NULL,
    "user_agent" text,
    "ip_address" text,
    "created_at" timestamp DEFAULT now(),
    "last_used_at" timestamp DEFAULT now(),
    "expires_at" timestamp NOT NULL,
    "refresh_expires_at" timestamp NOT NULL,
    "revoked_at" timestamp,
    CONSTRAINT "customer_session_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "customer_session_refresh_token_unique" ON "customer_session" ("refresh_token_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_session_customer_idx" ON "customer_session" ("customer_id", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "customer_session_expiry_idx" ON "customer_session" ("expires_at");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "order_customer_history_idx" ON "order" ("customer_id", "created_id");
