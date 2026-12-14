const { and, desc, eq, isNull, sql } = require("drizzle-orm")
const db = require("../config/db")
const { customer, customerOtp } = require("../models")
const sendEmail = require("./email")
const { getCustomerOtpEmail } = require("./email-templates")
const {
    OTP_PURPOSES,
    OTP_EXPIRY_MINUTES,
    OTP_MAX_ATTEMPTS,
    OTP_RESEND_COOLDOWN_SECONDS,
    generateOtp,
    hashOtp,
    getOtpExpiryDate,
} = require("./customer-otp")

const GENERIC_OTP_MESSAGE =
    "If this email is registered, a verification code has been sent."

class CustomerAuthError extends Error {
    constructor(status, message, details) {
        super(message)
        this.status = status
        this.details = details
    }
}

const respondError = (res, error, fallbackMessage) => {
    if (error instanceof CustomerAuthError) {
        const body = { message: error.message }

        if (error.details) {
            Object.assign(body, error.details)
        }

        return res.status(error.status).json(body)
    }

    console.error(error)
    return res.status(500).json({ message: fallbackMessage })
}

const findCustomerByEmail = async (executor, email) => {
    const [row] = await executor
        .select()
        .from(customer)
        .where(sql`lower(${customer.email}) = ${email}`)
        .limit(1)

    return row ?? null
}

const getLatestPendingOtp = async (executor, customerId, purpose) => {
    const [row] = await executor
        .select()
        .from(customerOtp)
        .where(
            and(
                eq(customerOtp.customer_id, customerId),
                eq(customerOtp.purpose, purpose),
                isNull(customerOtp.verified_at),
                isNull(customerOtp.invalidated_at),
            ),
        )
        .orderBy(desc(customerOtp.created_at), desc(customerOtp.id))
        .limit(1)

    return row ?? null
}

const getCooldownRemaining = (createdAt) => {
    if (!createdAt) {
        return 0
    }

    const elapsed = Date.now() - new Date(createdAt).getTime()
    const remaining = Math.ceil(
        (OTP_RESEND_COOLDOWN_SECONDS * 1000 - elapsed) / 1000,
    )

    return remaining > 0 ? remaining : 0
}

const throwCooldownError = (res, retryAfter) => {
    res.set("Retry-After", String(Math.max(retryAfter, 1)))
    return res.status(429).json({
        message: `Please wait ${retryAfter} second${retryAfter === 1 ? "" : "s"} before requesting another code.`,
        retryAfter,
    })
}

const getClientMeta = (req) => {
    const ip = req.ip || req.socket?.remoteAddress

    return {
        ipAddress: ip ? String(ip).slice(0, 100) : null,
        userAgent:
            typeof req.get("user-agent") === "string"
                ? req.get("user-agent").slice(0, 300)
                : null,
    }
}

const issueOtp = async ({ customerRow, email, purpose }) => {
    const otp = generateOtp()
    const expiresAt = getOtpExpiryDate()
    const otpHash = hashOtp({
        otp,
        customerId: customerRow.id,
        email,
        purpose,
    })

    const [record] = await db.transaction(async (tx) => {
        await tx
            .update(customerOtp)
            .set({ invalidated_at: new Date() })
            .where(
                and(
                    eq(customerOtp.customer_id, customerRow.id),
                    eq(customerOtp.purpose, purpose),
                    isNull(customerOtp.verified_at),
                    isNull(customerOtp.invalidated_at),
                ),
            )

        return tx
            .insert(customerOtp)
            .values({
                customer_id: customerRow.id,
                email,
                purpose,
                otp_hash: otpHash,
                max_attempts: OTP_MAX_ATTEMPTS,
                expires_at: expiresAt,
            })
            .returning()
    })

    const template = getCustomerOtpEmail({
        otp,
        name: customerRow.name,
        purpose,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
    })

    try {
        await sendEmail({
            to: email,
            subject: template.subject,
            message: template.text,
            html: template.html,
        })
    } catch (error) {
        await db
            .update(customerOtp)
            .set({ invalidated_at: new Date() })
            .where(eq(customerOtp.id, record.id))
            .catch(() => null)
        console.error("unable to send customer OTP email", error?.message)
        throw new CustomerAuthError(
            503,
            "Unable to send the verification code right now. Please try again.",
        )
    }

    return record
}

module.exports = {
    OTP_PURPOSES,
    GENERIC_OTP_MESSAGE,
    CustomerAuthError,
    respondError,
    findCustomerByEmail,
    getLatestPendingOtp,
    getCooldownRemaining,
    throwCooldownError,
    getClientMeta,
    issueOtp,
}
