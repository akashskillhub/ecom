const config = {
    FRONTEND_LIVE_URL: process.env.FRONTEND_LIVE_URL,
    FRONTEND_Local_URL: process.env.FRONTEND_Local_URL,
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    FRONTEND_URL: process.env.NODE_ENV === "development"
        ? process.env.FRONTEND_Local_URL
        : process.env.FRONTEND_LIVE_URL
}

module.exports = config