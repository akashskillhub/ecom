// Lightweight in-memory rate limiting. The project has no rate-limit
// dependency; this middleware keeps public endpoints protected without
// adding one.
const createRateLimit = ({ windowMs, max, message }) => {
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
        const key = `${req.ip || req.socket?.remoteAddress || "unknown"}`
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

module.exports = { publicRateLimit, orderRateLimit }
