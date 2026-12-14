const crypto = require("crypto")
const config = require("../config")

const toPositiveInteger = (value, fallback) => {
    const parsed = Number.parseInt(value, 10)

    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

const OTP_LENGTH = 6
const OTP_EXPIRY_MINUTES = toPositiveInteger(config.OTP_EXPIRY_MINUTES, 5)
const OTP_MAX_ATTEMPTS = toPositiveInteger(config.OTP_MAX_ATTEMPTS, 5)
const OTP_RESEND_COOLDOWN_SECONDS = toPositiveInteger(
    config.OTP_RESEND_COOLDOWN_SECONDS,
    60,
)
const SESSION_DAYS = toPositiveInteger(config.CUSTOMER_SESSION_DAYS, 7)
const REFRESH_DAYS = toPositiveInteger(config.CUSTOMER_REFRESH_DAYS, 30)

const OTP_PURPOSES = {
    LOGIN: "login",
    EMAIL_CHANGE: "email_change",
}

const getSecret = () => {
    const secret = config.OTP_SECRET || config.JWT_SECRET

    if (!secret) {
        throw new Error("OTP_SECRET or JWT_SECRET must be configured")
    }

    return secret
}

const normalizeEmail = (value) =>
    typeof value === "string" ? value.trim().toLowerCase().slice(0, 254) : ""

const isValidEmail = (value) =>
    value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const generateOtp = () =>
    String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0")

const hashOtp = ({ otp, customerId, email, purpose }) =>
    crypto
        .createHmac("sha256", getSecret())
        .update(
            `${purpose}:${customerId}:${normalizeEmail(email)}:${String(otp)}`,
        )
        .digest("hex")

const safeEqualHex = (expected, actual) => {
    if (typeof expected !== "string" || typeof actual !== "string") {
        return false
    }

    const expectedBuffer = Buffer.from(expected, "hex")
    const actualBuffer = Buffer.from(actual, "hex")

    if (
        expectedBuffer.length === 0 ||
        expectedBuffer.length !== actualBuffer.length
    ) {
        return false
    }

    return crypto.timingSafeEqual(expectedBuffer, actualBuffer)
}

const verifyOtpHash = ({ otp, customerId, email, purpose, expectedHash }) =>
    safeEqualHex(
        expectedHash,
        hashOtp({ otp, customerId, email, purpose }),
    )

const hashToken = (value) =>
    crypto.createHash("sha256").update(String(value)).digest("hex")

const generateSessionToken = () => crypto.randomBytes(32).toString("hex")

// CSRF tokens are derived from the session id, so they can be handed back to
// the browser after a reload without ever storing the raw token in the DB.
const getCsrfToken = (sessionId) =>
    crypto
        .createHmac("sha256", getSecret())
        .update(`customer-csrf:${sessionId}`)
        .digest("hex")

const getOtpExpiryDate = (from = new Date()) =>
    new Date(from.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000)

const getSessionExpiryDate = (from = new Date()) =>
    new Date(from.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000)

const getRefreshExpiryDate = (from = new Date()) =>
    new Date(from.getTime() + REFRESH_DAYS * 24 * 60 * 60 * 1000)

module.exports = {
    OTP_LENGTH,
    OTP_EXPIRY_MINUTES,
    OTP_MAX_ATTEMPTS,
    OTP_RESEND_COOLDOWN_SECONDS,
    SESSION_DAYS,
    REFRESH_DAYS,
    OTP_PURPOSES,
    normalizeEmail,
    isValidEmail,
    generateOtp,
    hashOtp,
    verifyOtpHash,
    safeEqualHex,
    hashToken,
    generateSessionToken,
    getCsrfToken,
    getOtpExpiryDate,
    getSessionExpiryDate,
    getRefreshExpiryDate,
}
