const { integer, text, timestamp, index, uniqueIndex } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")
const customer = require("./customer")

// Server-side customer session. The browser receives a signed short-lived
// access token (JWT) in an httpOnly cookie and the mobile app receives the same
// token in its JSON response. The refresh token is opaque and only its SHA-256
// hash is stored here, which allows refresh-token rotation.
const customerSession = pgTable(
    "customer_session",
    {
        id: serial().primaryKey(),
        customer_id: integer("customer_id")
            .notNull()
            .references(() => customer.id, { onDelete: "cascade" }),
        refresh_token_hash: text("refresh_token_hash").notNull(),
        user_agent: text("user_agent"),
        ip_address: text("ip_address"),
        created_at: timestamp("created_at").defaultNow(),
        last_used_at: timestamp("last_used_at").defaultNow(),
        expires_at: timestamp("expires_at").notNull(),
        refresh_expires_at: timestamp("refresh_expires_at").notNull(),
        revoked_at: timestamp("revoked_at"),
    },
    (table) => [
        uniqueIndex("customer_session_refresh_token_unique").on(
            table.refresh_token_hash,
        ),
        index("customer_session_customer_idx").on(
            table.customer_id,
            table.created_at,
        ),
        index("customer_session_expiry_idx").on(table.expires_at),
    ],
)

module.exports = customerSession
