const express = require('express')
const config = require('./config')
require("dotenv").config({})

const app = express()

app.get("/health", async (req, res) => {
    return res.json({
        message: "server running",
        environment: config.NODE_ENV,
        frontend: config.FRONTEND_URL
    })
})

app.listen(5000, () => {
    console.log(`app running`)
})

module.exports = app