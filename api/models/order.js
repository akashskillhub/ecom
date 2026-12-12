const { text, integer } = require("drizzle-orm/pg-core")
const { timestamp } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")
const customer = require("./customer")
const product = require("./product")

const order = pgTable("order", {
    id: serial().primaryKey(),
    status: text().notNull().default("placed"),
    customer_id: integer().references(() => customer.id),
    // Kept for compatibility with the original single-product order schema.
    product_id: integer().references(() => product.id),
    qty: integer().notNull().default(1),
    subtotal: integer().notNull().default(0),
    discount: integer().notNull().default(0),
    shipping: integer().notNull().default(0),
    tax: integer().notNull().default(0),
    total: integer().notNull().default(0),
    shipping_name: text(),
    shipping_email: text(),
    shipping_mobile: text(),
    shipping_address: text(),
    shipping_city: text(),
    shipping_state: text(),
    shipping_pincode: text(),
    shipping_gender: text(),
    idempotency_key: text("idempotency_key").unique(),
    created_id: timestamp().defaultNow(),
})
module.exports = order

// status
// customer_id
// product_id,
// qty
// created_at
