const { text, integer, boolean, timestamp } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")

const product = pgTable("product", {
    id: serial().primaryKey(),
    name: text().notNull(),
    images: text().notNull(),
    price: integer().notNull(),
    original_price: integer("original_price"),
    size: text().notNull(),
    color: text().notNull(),
    gender: text().notNull(),
    stock: integer().notNull(),
    category: text().notNull(),
    material: text().notNull(),
    brand: text().notNull(),
    description: text(),
    slug: text().unique(),
    status: text().notNull().default("active"),
    featured: boolean().notNull().default(false),
    created_at: timestamp("created_at").defaultNow(),
})
module.exports = product
