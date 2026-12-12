const jwt = require("jsonwebtoken")
const { eq } = require("drizzle-orm")
const config = require("../config")
const db = require("../config/db")
const { admin } = require("../models")

// Verifies the httpOnly JWT cookie issued by /auth/admin/signin and ensures the
// admin account still exists before any management endpoint can be used.
const adminAuth = async (req, res, next) => {
    try {
        const token = req.cookies?.token

        if (typeof token !== "string" || !token.trim()) {
            return res.status(401).json({
                message: "Admin authentication required",
            })
        }

        let payload

        try {
            payload = jwt.verify(token, config.JWT_SECRET)
        } catch {
            return res.status(401).json({
                message: "Admin session is invalid or has expired",
            })
        }

        const adminId = Number(payload?.id)

        if (!Number.isSafeInteger(adminId) || adminId <= 0) {
            return res.status(401).json({
                message: "Admin session is invalid",
            })
        }

        const [result] = await db
            .select({
                id: admin.id,
                name: admin.name,
                email: admin.email,
            })
            .from(admin)
            .where(eq(admin.id, adminId))
            .limit(1)

        if (!result) {
            return res.status(401).json({
                message: "Admin account not found",
            })
        }

        req.admin = result
        return next()
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to verify admin session",
        })
    }
}

module.exports = adminAuth
