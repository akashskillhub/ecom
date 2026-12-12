const { text, integer, timestamp } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")
const order = require("./order")
const product = require("./product")

const orderItem = pgTable("order_item", {
    id: serial().primaryKey(),
    order_id: integer("order_id")
        .notNull()
        .references(() => order.id, { onDelete: "cascade" }),
    product_id: integer("product_id").references(() => product.id, {
        onDelete: "set null",
    }),
    product_name: text("product_name").notNull(),
    product_image: text("product_image"),
    unit_price: integer("unit_price").notNull(),
    original_price: integer("original_price"),
    qty: integer().notNull(),
    line_total: integer("line_total").notNull(),
    created_at: timestamp("created_at").defaultNow(),
})

module.exports = orderItem
