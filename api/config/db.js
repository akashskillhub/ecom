const { Pool } = require("pg")
const config = require(".")

const { drizzle } = require('drizzle-orm/node-postgres')

const pool = new Pool({
    connectionString: config.DATABASE_URL
})

const db = drizzle(pool)
module.exports = db


