const { text } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")

const admin = pgTable("admin", {
    id: serial().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    password: text().notNull()
})

module.exports = admin