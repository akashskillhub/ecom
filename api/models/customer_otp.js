const { integer, text, timestamp, index } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")
const customer = require("./customer")

// One row per OTP request. Only a keyed hash of the code is stored; the raw
// code exists only in the email that is sent to the customer.
const customerOtp = pgTable(
    "customer_otp",
    {
        id: serial().primaryKey(),
        customer_id: integer("customer_id")
            .notNull()
            .references(() => customer.id, { onDelete: "cascade" }),
        email: text().notNull(),
        purpose: text().notNull().default("login"),
        otp_hash: text("otp_hash").notNull(),
        attempts: integer().notNull().default(0),
        max_attempts: integer("max_attempts").notNull().default(5),
        expires_at: timestamp("expires_at").notNull(),
        verified_at: timestamp("verified_at"),
        invalidated_at: timestamp("invalidated_at"),
        created_at: timestamp("created_at").defaultNow(),
    },
    (table) => [
        index("customer_otp_lookup_idx").on(
            table.customer_id,
            table.purpose,
            table.created_at,
        ),
        index("customer_otp_email_idx").on(
            table.email,
            table.purpose,
            table.created_at,
        ),
    ],
)

module.exports = customerOtp
