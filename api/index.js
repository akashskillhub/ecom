const express = require('express')
const config = require('./config')
require("dotenv").config({})
const cookieParser = require("cookie-parser")
const cors = require("cors")
const app = express()
app.set("trust proxy", 1)
app.use(cookieParser())
app.use(express.json())
app.use(cors({ origin: config.FRONTEND_URL, credentials: true }))

app.get("/health", async (req, res) => {
    return res.json({
        message: "server running",
        environment: config.NODE_ENV,
        frontend: config.FRONTEND_URL
    })
})
app.use("/auth", require("./routes/auth.routes"))
app.use("/admin", require("./routes/admin.routes"))
app.use("/public", require("./routes/public.routes"))
app.use("/customer", require("./routes/customer.routes"))

app.listen(5000, () => {
    console.log(`app running`)
})

module.exports = app