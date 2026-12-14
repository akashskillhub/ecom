// Lightweight in-memory rate limiting. The project has no rate-limit
// dependency; this middleware keeps public endpoints protected without
// adding one.
const getClientIp = (req) =>
    req.ip || req.socket?.remoteAddress || "unknown"

const createRateLimit = ({ windowMs, max, message, keyGenerator }) => {
    const buckets = new Map()

    const cleanup = setInterval(() => {
        const now = Date.now()

        for (const [key, bucket] of buckets) {
            if (bucket.resetAt <= now) {
                buckets.delete(key)
            }
        }
    }, 60 * 1000)

    if (typeof cleanup.unref === "function") {
        cleanup.unref()
    }

    return (req, res, next) => {
        const key = keyGenerator
            ? keyGenerator(req)
            : getClientIp(req)
        const now = Date.now()
        let bucket = buckets.get(key)

        if (!bucket || bucket.resetAt <= now) {
            bucket = { count: 0, resetAt: now + windowMs }
            buckets.set(key, bucket)
        }

        bucket.count += 1

        if (bucket.count > max) {
            const retryAfter = Math.ceil((bucket.resetAt - now) / 1000)
            res.set("Retry-After", String(Math.max(retryAfter, 1)))
            return res.status(429).json({ message })
        }

        return next()
    }
}

const publicRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    message: "Too many requests. Please try again later.",
})

const orderRateLimit = createRateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    message: "Too many order attempts. Please try again later.",
})

const emailKey = (req) => {
    const email =
        typeof req.body?.email === "string"
            ? req.body.email.trim().toLowerCase().slice(0, 254)
            : ""

    return `${getClientIp(req)}:${email}`
}

// OTP generation: 5 requests per email/client pair in 15 minutes. The DB level
// resend cooldown additionally prevents a single code being replaced faster
// than the 60 second cooldown.
const customerOtpRequestRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many verification code requests. Please try again later.",
    keyGenerator: emailKey,
})

// A single IP cannot cycle through many addresses to trigger OTP emails.
const customerOtpIpRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many verification code requests. Please try again later.",
    keyGenerator: getClientIp,
})

const customerOtpVerifyRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many verification attempts. Please try again later.",
    keyGenerator: emailKey,
})

const customerKey = (req) =>
    `customer:${req.customer?.id ?? getClientIp(req)}`

// Profile updates are rare. Loose enough for normal use, tight enough that a
// session holder cannot hammer the endpoint.
const customerProfileRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Too many profile updates. Please try again later.",
    keyGenerator: customerKey,
})

// Email changes trigger outbound mail; cap them separately from normal edits.
const customerEmailChangeRateLimit = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many email verification requests. Please try again later.",
    keyGenerator: customerKey,
})

module.exports = {
    createRateLimit,
    publicRateLimit,
    orderRateLimit,
    customerOtpRequestRateLimit,
    customerOtpIpRateLimit,
    customerOtpVerifyRateLimit,
    customerProfileRateLimit,
    customerEmailChangeRateLimit,
}
