const fs = require("fs")
const path = require("path")
const { Pool } = require("pg")
const config = require("../config")

const migrationPath = path.join(
    __dirname,
    "../drizzle/0003_customer_auth.sql",
)

const migrate = async () => {
    const sql = fs.readFileSync(migrationPath, "utf8")
    const pool = new Pool({ connectionString: config.DATABASE_URL })

    try {
        await pool.query(sql)
        console.log("customer authentication migration complete")
    } finally {
        await pool.end()
    }
}

migrate().catch((error) => {
    console.error(error)
    process.exit(1)
})
