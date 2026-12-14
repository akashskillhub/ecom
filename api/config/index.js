require("dotenv").config({})
const config = {
    FRONTEND_LIVE_URL: process.env.FRONTEND_LIVE_URL,
    FRONTEND_Local_URL: process.env.FRONTEND_Local_URL,
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    FRONTEND_URL: process.env.NODE_ENV === "development"
        ? process.env.FRONTEND_Local_URL
        : process.env.FRONTEND_LIVE_URL,
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    JWT_SECRET: process.env.JWT_SECRET,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    EMAIL: process.env.EMAIL,
    EMAIL_PASS: process.env.EMAIL_PASS,
    APP_NAME: process.env.APP_NAME || "Shop Admin",
    OTP_SECRET: process.env.OTP_SECRET,
    OTP_EXPIRY_MINUTES: process.env.OTP_EXPIRY_MINUTES || 5,
    OTP_MAX_ATTEMPTS: process.env.OTP_MAX_ATTEMPTS || 5,
    OTP_RESEND_COOLDOWN_SECONDS: process.env.OTP_RESEND_COOLDOWN_SECONDS || 60,
    CUSTOMER_SESSION_DAYS: process.env.CUSTOMER_SESSION_DAYS || 7,
    CUSTOMER_REFRESH_DAYS: process.env.CUSTOMER_REFRESH_DAYS || 30,
}

module.exports = config