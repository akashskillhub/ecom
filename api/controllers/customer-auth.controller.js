const jwt = require("jsonwebtoken")
const { and, desc, eq, isNull } = require("drizzle-orm")
const db = require("../config/db")
const config = require("../config")
const { customer, customerOtp, customerSession } = require("../models")
const {
    OTP_PURPOSES,
    OTP_EXPIRY_MINUTES,
    OTP_RESEND_COOLDOWN_SECONDS,
    SESSION_DAYS,
    normalizeEmail,
    isValidEmail,
    generateSessionToken,
    hashToken,
    verifyOtpHash,
    getCsrfToken,
    getSessionExpiryDate,
    getRefreshExpiryDate,
} = require("../utils/customer-otp")
const {
    GENERIC_OTP_MESSAGE,
    CustomerAuthError,
    respondError,
    findCustomerByEmail,
    getLatestPendingOtp,
    getCooldownRemaining,
    throwCooldownError,
    getClientMeta,
    issueOtp,
} = require("../utils/customer-auth-shared")
const {
    CUSTOMER_ACCESS_COOKIE,
    CUSTOMER_REFRESH_COOKIE,
    getAccessCookieOptions,
    getRefreshCookieOptions,
    getClearAccessCookieOptions,
    getClearRefreshCookieOptions,
    readBearerToken,
    isMobileClient,
    toCustomerDto,
} = require("../utils/customer-session")

// Keeps the response shape identical for registered and unregistered email
// addresses, including the resend cooldown. The in-memory map only smooths
// unknown addresses (there is no DB row to inspect); the DB cooldown remains
// the source of truth for real customers.
const memoryCooldowns = new Map()

const getMemoryCooldown = (email) => {
    const availableAt = memoryCooldowns.get(email)

    if (!availableAt) {
        return 0
    }

    const remaining = Math.ceil((availableAt - Date.now()) / 1000)

    if (remaining <= 0) {
        memoryCooldowns.delete(email)
        return 0
    }

    return remaining
}

const setMemoryCooldown = (email) => {
    memoryCooldowns.set(
        email,
        Date.now() + OTP_RESEND_COOLDOWN_SECONDS * 1000,
    )

    if (memoryCooldowns.size > 5000) {
        const now = Date.now()

        for (const [key, availableAt] of memoryCooldowns) {
            if (availableAt <= now) {
                memoryCooldowns.delete(key)
            }
        }
    }
}

const validateEmailInput = (value) => {
    const email = normalizeEmail(value)

    if (!email || !isValidEmail(email)) {
        throw new CustomerAuthError(
            400,
            "Please correct the highlighted fields",
            { errors: { email: "Enter a valid email address" } },
        )
    }

    return email
}

const delay = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds))

const createCustomerSession = async ({
    customerRow,
    req,
    res,
    sessionId = null,
    refreshToken = null,
}) => {
    const now = new Date()
    const nextRefreshToken = refreshToken || generateSessionToken()
    const client = getClientMeta(req)

    let session

    if (sessionId) {
        ;[session] = await db
            .update(customerSession)
            .set({
                refresh_token_hash: hashToken(nextRefreshToken),
                expires_at: getSessionExpiryDate(now),
                refresh_expires_at: getRefreshExpiryDate(now),
                last_used_at: now,
            })
            .where(eq(customerSession.id, sessionId))
            .returning()
    } else {
        ;[session] = await db
            .insert(customerSession)
            .values({
                customer_id: customerRow.id,
                refresh_token_hash: hashToken(nextRefreshToken),
                user_agent: client.userAgent,
                ip_address: client.ipAddress,
                expires_at: getSessionExpiryDate(now),
                refresh_expires_at: getRefreshExpiryDate(now),
            })
            .returning()
    }

    const token = jwt.sign(
        {
            sub: customerRow.id,
            sid: session.id,
            typ: "customer",
        },
        config.JWT_SECRET,
        { expiresIn: SESSION_DAYS * 24 * 60 * 60 },
    )

    res.cookie(CUSTOMER_ACCESS_COOKIE, token, getAccessCookieOptions())
    res.cookie(
        CUSTOMER_REFRESH_COOKIE,
        nextRefreshToken,
        getRefreshCookieOptions(),
    )

    return {
        token,
        refreshToken: nextRefreshToken,
        csrfToken: getCsrfToken(session.id),
        session,
    }
}

const buildAuthResult = ({ customerRow, sessionData, req }) => {
    const result = {
        authenticated: true,
        customer: toCustomerDto(customerRow),
        csrfToken: sessionData.csrfToken,
        expiresAt: sessionData.session.expires_at,
    }

    // Tokens are only returned for the mobile client, which cannot use the
    // httpOnly cookie. The web app authenticates exclusively with the cookie.
    if (isMobileClient(req)) {
        result.token = sessionData.token
        result.refreshToken = sessionData.refreshToken
        result.refreshExpiresAt = sessionData.session.refresh_expires_at
    }

    return result
}

const sendOtp = async (req, res) => {
    try {
        const email = validateEmailInput(req.body?.email)
        const memoryCooldown = getMemoryCooldown(email)

        if (memoryCooldown > 0) {
            return throwCooldownError(res, memoryCooldown)
        }

        const customerRow = await findCustomerByEmail(db, email)

        if (!customerRow || customerRow.status === "blocked") {
            // Burn a comparable amount of CPU and return the same generic
            // success response as a real request, without creating an OTP.
            hashToken(`${email}:login`);
            await delay(120)
            setMemoryCooldown(email)

            return res.status(200).json({
                message: GENERIC_OTP_MESSAGE,
                result: {
                    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
                    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
                },
            })
        }

        const latestOtp = await getLatestPendingOtp(
            db,
            customerRow.id,
            OTP_PURPOSES.LOGIN,
        )
        const cooldown = getCooldownRemaining(latestOtp?.created_at)

        if (cooldown > 0) {
            setMemoryCooldown(email)
            return throwCooldownError(res, cooldown)
        }

        await issueOtp({
            customerRow,
            email,
            purpose: OTP_PURPOSES.LOGIN,
        })
        setMemoryCooldown(email)

        return res.status(200).json({
            message: GENERIC_OTP_MESSAGE,
            result: {
                cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
                expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to send verification code")
    }
}

const resendOtp = sendOtp

const verifyLoginOtp = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email)
        const otp =
            typeof req.body?.otp === "string" || typeof req.body?.otp === "number"
                ? String(req.body.otp).trim()
                : ""

        if (!email || !isValidEmail(email)) {
            throw new CustomerAuthError(
                400,
                "Please correct the highlighted fields",
                { errors: { email: "Enter a valid email address" } },
            )
        }

        if (!/^\d{4,6}$/.test(otp)) {
            throw new CustomerAuthError(
                400,
                "Please correct the highlighted fields",
                { errors: { otp: "Enter the code from your email" } },
            )
        }

        const customerRow = await findCustomerByEmail(db, email)

        if (!customerRow) {
            // Work comparable to a real hash comparison.
            hashToken(`${email}:${otp}`)
            throw new CustomerAuthError(
                400,
                "Invalid or expired verification code.",
            )
        }

        const outcome = await db.transaction(async (tx) => {
            const [record] = await tx
                .select()
                .from(customerOtp)
                .where(
                    and(
                        eq(customerOtp.customer_id, customerRow.id),
                        eq(customerOtp.purpose, OTP_PURPOSES.LOGIN),
                        isNull(customerOtp.verified_at),
                        isNull(customerOtp.invalidated_at),
                    ),
                )
                .orderBy(desc(customerOtp.created_at), desc(customerOtp.id))
                .limit(1)
                .for("update")

            if (!record) {
                return { kind: "missing" }
            }

            if (new Date(record.expires_at).getTime() <= Date.now()) {
                await tx
                    .update(customerOtp)
                    .set({ invalidated_at: new Date() })
                    .where(eq(customerOtp.id, record.id))

                return { kind: "expired" }
            }

            if (record.attempts >= record.max_attempts) {
                await tx
                    .update(customerOtp)
                    .set({ invalidated_at: new Date() })
                    .where(eq(customerOtp.id, record.id))

                return { kind: "attempts" }
            }

            const valid = verifyOtpHash({
                otp,
                customerId: customerRow.id,
                email: record.email,
                purpose: record.purpose,
                expectedHash: record.otp_hash,
            })

            if (!valid) {
                const nextAttempts = record.attempts + 1
                const exhausted = nextAttempts >= record.max_attempts

                await tx
                    .update(customerOtp)
                    .set({
                        attempts: nextAttempts,
                        ...(exhausted
                            ? { invalidated_at: new Date() }
                            : {}),
                    })
                    .where(eq(customerOtp.id, record.id))

                return {
                    kind: exhausted ? "attempts" : "invalid",
                    attemptsRemaining: Math.max(
                        record.max_attempts - nextAttempts,
                        0,
                    ),
                }
            }

            await tx
                .update(customerOtp)
                .set({ verified_at: new Date() })
                .where(eq(customerOtp.id, record.id))

            return { kind: "verified" }
        })

        if (outcome.kind === "missing") {
            throw new CustomerAuthError(
                400,
                "Invalid or expired verification code.",
            )
        }

        if (outcome.kind === "expired") {
            throw new CustomerAuthError(
                400,
                "This verification code has expired. Please request a new one.",
            )
        }

        if (outcome.kind === "attempts") {
            throw new CustomerAuthError(
                429,
                "Too many incorrect attempts. Please request a new code.",
            )
        }

        if (outcome.kind === "invalid") {
            throw new CustomerAuthError(
                400,
                "Invalid verification code.",
                { attemptsRemaining: outcome.attemptsRemaining },
            )
        }

        // Only reveal a block after the caller has proven control of the
        // mailbox with a valid code, so arbitrary addresses cannot be probed.
        if (customerRow.status === "blocked") {
            throw new CustomerAuthError(
                403,
                "This account has been blocked. Please contact support.",
            )
        }

        memoryCooldowns.delete(email)

        const sessionData = await createCustomerSession({
            customerRow,
            req,
            res,
        })

        return res.status(200).json({
            message: "Login successful",
            result: buildAuthResult({
                customerRow,
                sessionData,
                req,
            }),
        })
    } catch (error) {
        return respondError(res, error, "unable to verify code")
    }
}

const getSession = async (req, res) => {
    try {
        return res.status(200).json({
            message: "customer session success",
            result: {
                authenticated: true,
                customer: req.customer,
                csrfToken: getCsrfToken(req.customerSession.id),
                expiresAt: req.customerSession.expiresAt,
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load session")
    }
}

const refreshSession = async (req, res) => {
    try {
        const bodyToken =
            typeof req.body?.refreshToken === "string"
                ? req.body.refreshToken.trim()
                : ""
        const cookieToken = req.cookies?.[CUSTOMER_REFRESH_COOKIE]
        const refreshToken = bodyToken || cookieToken

        if (!refreshToken) {
            throw new CustomerAuthError(
                401,
                "Customer session is invalid or has expired",
            )
        }

        const refreshHash = hashToken(refreshToken)

        const outcome = await db.transaction(async (tx) => {
            const [session] = await tx
                .select()
                .from(customerSession)
                .where(
                    and(
                        eq(customerSession.refresh_token_hash, refreshHash),
                        isNull(customerSession.revoked_at),
                    ),
                )
                .limit(1)
                .for("update")

            if (
                !session ||
                new Date(session.refresh_expires_at).getTime() <= Date.now()
            ) {
                return { kind: "invalid" }
            }

            const [account] = await tx
                .select()
                .from(customer)
                .where(eq(customer.id, session.customer_id))
                .limit(1)

            if (!account) {
                return { kind: "invalid" }
            }

            if (account.status === "blocked") {
                await tx
                    .update(customerSession)
                    .set({ revoked_at: new Date() })
                    .where(eq(customerSession.id, session.id))

                return { kind: "blocked" }
            }

            return { kind: "ok", account, sessionId: session.id }
        })

        if (outcome.kind === "blocked") {
            throw new CustomerAuthError(
                403,
                "This account has been blocked. Please contact support.",
            )
        }

        if (outcome.kind !== "ok") {
            throw new CustomerAuthError(
                401,
                "Customer session is invalid or has expired",
            )
        }

        const sessionData = await createCustomerSession({
            customerRow: outcome.account,
            req,
            res,
            sessionId: outcome.sessionId,
        })

        return res.status(200).json({
            message: "customer session refreshed",
            result: buildAuthResult({
                customerRow: outcome.account,
                sessionData,
                req,
            }),
        })
    } catch (error) {
        return respondError(res, error, "unable to refresh session")
    }
}

const logout = async (req, res) => {
    try {
        const bearerToken = readBearerToken(req)
        const accessToken =
            bearerToken || req.cookies?.[CUSTOMER_ACCESS_COOKIE]
        const sessionIds = new Set()

        if (typeof accessToken === "string" && accessToken.trim()) {
            try {
                const payload = jwt.verify(accessToken, config.JWT_SECRET)
                const sessionId = Number(payload?.sid)

                if (
                    payload?.typ === "customer" &&
                    Number.isSafeInteger(sessionId) &&
                    sessionId > 0
                ) {
                    sessionIds.add(sessionId)
                }
            } catch {
                // An expired access token is fine: logout is idempotent and the
                // refresh token below can still revoke the session.
            }
        }

        const bodyRefreshToken =
            typeof req.body?.refreshToken === "string"
                ? req.body.refreshToken.trim()
                : ""
        const refreshToken =
            bodyRefreshToken || req.cookies?.[CUSTOMER_REFRESH_COOKIE]

        if (refreshToken) {
            const [row] = await db
                .select({ id: customerSession.id })
                .from(customerSession)
                .where(
                    eq(
                        customerSession.refresh_token_hash,
                        hashToken(refreshToken),
                    ),
                )
                .limit(1)

            if (row) {
                sessionIds.add(row.id)
            }
        }

        for (const id of sessionIds) {
            await db
                .update(customerSession)
                .set({ revoked_at: new Date() })
                .where(eq(customerSession.id, id))
        }

        res.clearCookie(
            CUSTOMER_ACCESS_COOKIE,
            getClearAccessCookieOptions(),
        )
        res.clearCookie(
            CUSTOMER_REFRESH_COOKIE,
            getClearRefreshCookieOptions(),
        )

        return res.status(200).json({
            message: "logout success",
        })
    } catch (error) {
        return respondError(res, error, "unable to logout")
    }
}

module.exports = {
    sendOtp,
    resendOtp,
    verifyLoginOtp,
    getSession,
    refreshSession,
    logout,
}
