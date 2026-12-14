const jwt = require("jsonwebtoken")
const { eq } = require("drizzle-orm")
const config = require("../config")
const db = require("../config/db")
const { customer, customerSession } = require("../models")
const {
    CUSTOMER_ACCESS_COOKIE,
    toCustomerDto,
    readBearerToken,
} = require("../utils/customer-session")
const { getCsrfToken, safeEqualHex } = require("../utils/customer-otp")

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])
const LAST_USED_UPDATE_MS = 60 * 1000

// Validates the httpOnly cookie issued to the web app or the bearer token
// issued to the mobile app. In both cases the server-side session row is the
// source of truth, so logout/revocation takes effect immediately.
const customerAuth = async (req, res, next) => {
    try {
        const bearerToken = readBearerToken(req)
        const cookieToken = req.cookies?.[CUSTOMER_ACCESS_COOKIE]
        const token = bearerToken || cookieToken
        const authSource = bearerToken ? "bearer" : "cookie"

        if (typeof token !== "string" || !token.trim()) {
            return res.status(401).json({
                message: "Customer authentication required",
            })
        }

        let payload

        try {
            payload = jwt.verify(token, config.JWT_SECRET)
        } catch {
            return res.status(401).json({
                message: "Customer session is invalid or has expired",
            })
        }

        if (payload?.typ !== "customer") {
            return res.status(401).json({
                message: "Customer session is invalid",
            })
        }

        const customerId = Number(payload.sub)
        const sessionId = Number(payload.sid)

        if (
            !Number.isSafeInteger(customerId) ||
            customerId <= 0 ||
            !Number.isSafeInteger(sessionId) ||
            sessionId <= 0
        ) {
            return res.status(401).json({
                message: "Customer session is invalid",
            })
        }

        const [session] = await db
            .select()
            .from(customerSession)
            .where(eq(customerSession.id, sessionId))
            .limit(1)

        if (
            !session ||
            session.customer_id !== customerId ||
            session.revoked_at ||
            new Date(session.expires_at).getTime() <= Date.now()
        ) {
            return res.status(401).json({
                message: "Customer session is invalid or has expired",
            })
        }

        const [account] = await db
            .select()
            .from(customer)
            .where(eq(customer.id, customerId))
            .limit(1)

        if (!account) {
            return res.status(401).json({
                message: "Customer account not found",
            })
        }

        if (account.status === "blocked") {
            return res.status(403).json({
                message: "This account has been blocked. Please contact support.",
            })
        }

        if (authSource === "cookie" && !SAFE_METHODS.has(req.method)) {
            const csrfHeader = req.get("x-csrf-token")
            const expected = getCsrfToken(sessionId)

            if (!csrfHeader || !safeEqualHex(expected, csrfHeader)) {
                return res.status(403).json({
                    message: "CSRF verification failed. Please refresh and try again.",
                })
            }
        }

        const lastUsed = session.last_used_at
            ? new Date(session.last_used_at).getTime()
            : 0

        if (Date.now() - lastUsed > LAST_USED_UPDATE_MS) {
            await db
                .update(customerSession)
                .set({ last_used_at: new Date() })
                .where(eq(customerSession.id, sessionId))
        }

        req.customer = toCustomerDto(account)
        req.customerSession = {
            id: session.id,
            expiresAt: session.expires_at,
            refreshExpiresAt: session.refresh_expires_at,
        }
        req.authSource = authSource

        return next()
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to verify customer session",
        })
    }
}

module.exports = customerAuth
