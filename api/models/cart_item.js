const { integer, timestamp, uniqueIndex } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")
const cart = require("./cart")
const product = require("./product")

const cartItem = pgTable(
    "cart_item",
    {
        id: serial().primaryKey(),
        cart_id: integer("cart_id")
            .notNull()
            .references(() => cart.id, { onDelete: "cascade" }),
        product_id: integer("product_id")
            .notNull()
            .references(() => product.id, { onDelete: "cascade" }),
        qty: integer().notNull().default(1),
        created_at: timestamp("created_at").defaultNow(),
        updated_at: timestamp("updated_at").defaultNow(),
    },
    (table) => [
        uniqueIndex("cart_item_cart_product_unique").on(
            table.cart_id,
            table.product_id,
        ),
    ],
)

module.exports = cartItem
