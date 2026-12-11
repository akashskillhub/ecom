const { text } = require("drizzle-orm/pg-core")
const { timestamp } = require("drizzle-orm/pg-core")
const { serial } = require("drizzle-orm/pg-core")
const { pgTable } = require("drizzle-orm/pg-core")

const customer = pgTable("customer", {
    id: serial().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    mobile: text().notNull().unique(),
    address: text().notNull(),
    gender: text().notNull(),
    otp: text(),
    otpExpiry: timestamp("otp_expiry"),
})

module.exports = customer