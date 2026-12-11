const { text, integer } = require("drizzle-orm/pg-core")
const { timestamp } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")

const product = pgTable("product", {
    id: serial().primaryKey(),
    name: text().notNull(),
    images: text().notNull(),
    price: integer().notNull(),
    size: text().notNull(),
    color: text().notNull(),
    gender: text().notNull(),
    stock: integer().notNull(),
    category: text().notNull(),
    material: text().notNull(),
    brand: text().notNull(),
})
module.exports = product