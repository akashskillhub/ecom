const {
    and,
    asc,
    desc,
    eq,
    inArray,
    isNull,
    ne,
    sql,
} = require("drizzle-orm")
const db = require("../config/db")
const { customer, customerOtp, customerSession, order, orderItem } = require("../models")
const { getOrderNumber } = require("../utils/order-number")
const {
    OTP_PURPOSES,
    OTP_EXPIRY_MINUTES,
    OTP_RESEND_COOLDOWN_SECONDS,
    normalizeEmail,
    isValidEmail,
    verifyOtpHash,
} = require("../utils/customer-otp")
const {
    CustomerAuthError,
    respondError,
    getLatestPendingOtp,
    getCooldownRemaining,
    throwCooldownError,
    issueOtp,
} = require("../utils/customer-auth-shared")
const { toCustomerDto } = require("../utils/customer-session")

const CUSTOMER_GENDERS = ["Male", "Female", "Other"]
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

const cleanText = (value, maxLength = 200) => {
    if (typeof value !== "string") {
        return ""
    }

    return value.trim().replace(/\s+/g, " ").slice(0, maxLength)
}

const cleanMultiline = (value, maxLength = 1000) => {
    if (typeof value !== "string") {
        return ""
    }

    return value.trim().slice(0, maxLength)
}

const cleanMobile = (value) => {
    if (typeof value !== "string") {
        return ""
    }

    return value.replace(/[\s()-]/g, "").slice(0, 20)
}

const parsePositiveInteger = (value) => {
    if (typeof value === "number") {
        return Number.isInteger(value) && value > 0 ? value : null
    }

    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        const parsed = Number(value)

        return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
    }

    return null
}

const getPagination = (query) => {
    const rawPage = Number.parseInt(query.page, 10)
    const rawLimit = Number.parseInt(query.limit, 10)
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
    const limit =
        Number.isInteger(rawLimit) && rawLimit > 0
            ? Math.min(rawLimit, MAX_PAGE_SIZE)
            : DEFAULT_PAGE_SIZE

    return { page, limit }
}

const buildPagination = (pagination, total) => {
    const totalPages = total === 0 ? 0 : Math.ceil(total / pagination.limit)

    return {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages,
        hasNextPage: pagination.page < totalPages,
        hasPreviousPage: pagination.page > 1,
    }
}

const validateProfileInput = (body, current) => {
    const errors = {}
    const name = cleanText(
        body?.name ?? body?.fullName ?? current.name,
        120,
    )
    const email = normalizeEmail(
        body?.email === undefined ? current.email : body.email,
    )
    const mobile = cleanMobile(
        body?.mobile === undefined ? current.mobile : body.mobile,
    )
    const address = cleanMultiline(
        body?.address === undefined ? current.address : body.address,
        500,
    )
    const city = cleanText(
        body?.city === undefined ? current.city ?? "" : body.city,
        100,
    )
    const state = cleanText(
        body?.state === undefined ? current.state ?? "" : body.state,
        100,
    )
    const pincode = cleanText(
        body?.pincode === undefined ? current.pincode ?? "" : body.pincode,
        10,
    )
    const genderInput = cleanText(
        body?.gender === undefined ? current.gender : body.gender,
        20,
    ).toLowerCase()
    const gender = genderInput
        ? genderInput.charAt(0).toUpperCase() + genderInput.slice(1)
        : ""

    if (name.length < 2) {
        errors.name = "Enter your full name"
    }

    if (!email || !isValidEmail(email)) {
        errors.email = "Enter a valid email address"
    }

    if (!/^\+?\d{7,15}$/.test(mobile)) {
        errors.mobile = "Enter a valid mobile number"
    }

    if (address.length < 5) {
        errors.address = "Enter your address"
    }

    if (city.length < 2) {
        errors.city = "Enter your city"
    }

    if (state.length < 2) {
        errors.state = "Enter your state"
    }

    if (!/^\d{6}$/.test(pincode)) {
        errors.pincode = "Enter a valid 6-digit pincode"
    }

    if (!CUSTOMER_GENDERS.includes(gender)) {
        errors.gender = "Select a gender"
    }

    if (Object.keys(errors).length > 0) {
        throw new CustomerAuthError(
            400,
            "Please correct the highlighted fields",
            { errors },
        )
    }

    return { name, email, mobile, address, city, state, pincode, gender }
}

const getCurrentCustomer = async (customerId, executor = db) => {
    const [row] = await executor
        .select()
        .from(customer)
        .where(eq(customer.id, customerId))
        .limit(1)

    if (!row) {
        throw new CustomerAuthError(404, "Customer account not found")
    }

    return row
}

const getPendingEmailChange = async (customerId) => {
    const pending = await getLatestPendingOtp(
        db,
        customerId,
        OTP_PURPOSES.EMAIL_CHANGE,
    )

    if (!pending) {
        return null
    }

    if (new Date(pending.expires_at).getTime() <= Date.now()) {
        return null
    }

    return pending
}

const buildProfileResult = async (customerRow) => {
    const pending = await getPendingEmailChange(customerRow.id)

    return {
        ...toCustomerDto(customerRow),
        pendingEmail: pending?.email ?? null,
        emailChangeExpiresAt: pending?.expires_at ?? null,
    }
}

const getProfile = async (req, res) => {
    try {
        const customerRow = await getCurrentCustomer(req.customer.id)

        return res.status(200).json({
            message: "getProfile success",
            result: await buildProfileResult(customerRow),
        })
    } catch (error) {
        return respondError(res, error, "unable to get profile")
    }
}

const ensureProfileUniqueFields = async (executor, { customerId, email, mobile }) => {
    const [emailOwner] = await executor
        .select({ id: customer.id })
        .from(customer)
        .where(
            and(
                sql`lower(${customer.email}) = ${email}`,
                ne(customer.id, customerId),
            ),
        )
        .limit(1)

    if (emailOwner) {
        throw new CustomerAuthError(
            409,
            "This email address is already in use",
            { errors: { email: "This email address is already in use" } },
        )
    }

    const [mobileOwner] = await executor
        .select({ id: customer.id })
        .from(customer)
        .where(and(eq(customer.mobile, mobile), ne(customer.id, customerId)))
        .limit(1)

    if (mobileOwner) {
        throw new CustomerAuthError(
            409,
            "This mobile number is already in use",
            { errors: { mobile: "This mobile number is already in use" } },
        )
    }
}

const updateProfile = async (req, res) => {
    try {
        const customerId = req.customer.id
        const current = await getCurrentCustomer(customerId)
        const input = validateProfileInput(req.body, current)
        const emailChanged = input.email !== normalizeEmail(current.email)
        const pending = await getLatestPendingOtp(
            db,
            customerId,
            OTP_PURPOSES.EMAIL_CHANGE,
        )

        await ensureProfileUniqueFields(db, {
            customerId,
            email: input.email,
            mobile: input.mobile,
        })

        if (!emailChanged) {
            const [updated] = await db.transaction(async (tx) => {
                if (pending) {
                    await tx
                        .update(customerOtp)
                        .set({ invalidated_at: new Date() })
                        .where(eq(customerOtp.id, pending.id))
                }

                return tx
                    .update(customer)
                    .set({
                        name: input.name,
                        email: input.email,
                        mobile: input.mobile,
                        address: input.address,
                        city: input.city,
                        state: input.state,
                        pincode: input.pincode,
                        gender: input.gender,
                    })
                    .where(eq(customer.id, customerId))
                    .returning()
            })

            return res.status(200).json({
                message: "Profile updated successfully",
                result: {
                    customer: toCustomerDto(updated),
                    requiresEmailVerification: false,
                    emailChange: null,
                },
            })
        }

        const cooldown = getCooldownRemaining(pending?.created_at)

        if (cooldown > 0) {
            return throwCooldownError(res, cooldown)
        }

        // The current email stays unchanged until the new address is verified.
        const [updated] = await db
            .update(customer)
            .set({
                name: input.name,
                mobile: input.mobile,
                address: input.address,
                city: input.city,
                state: input.state,
                pincode: input.pincode,
                gender: input.gender,
            })
            .where(eq(customer.id, customerId))
            .returning()

        await issueOtp({
            customerRow: updated,
            email: input.email,
            purpose: OTP_PURPOSES.EMAIL_CHANGE,
        })

        return res.status(200).json({
            message:
                "Your details were saved. Verify the new email address to complete the change.",
            result: {
                customer: toCustomerDto(updated),
                requiresEmailVerification: true,
                emailChange: {
                    email: input.email,
                    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
                    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
                },
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to update profile")
    }
}

const resendEmailChangeOtp = async (req, res) => {
    try {
        const customerId = req.customer.id
        const current = await getCurrentCustomer(customerId)
        const pending = await getLatestPendingOtp(
            db,
            customerId,
            OTP_PURPOSES.EMAIL_CHANGE,
        )

        if (
            !pending ||
            normalizeEmail(pending.email) === normalizeEmail(current.email)
        ) {
            throw new CustomerAuthError(
                400,
                "No email change is pending. Update your email address first.",
            )
        }

        const cooldown = getCooldownRemaining(pending.created_at)

        if (cooldown > 0) {
            return throwCooldownError(res, cooldown)
        }

        await issueOtp({
            customerRow: current,
            email: pending.email,
            purpose: OTP_PURPOSES.EMAIL_CHANGE,
        })

        return res.status(200).json({
            message: "A new verification code was sent to the pending email address.",
            result: {
                email: pending.email,
                expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
                cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to resend verification code")
    }
}

const verifyEmailChange = async (req, res) => {
    try {
        const customerId = req.customer.id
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

        const outcome = await db.transaction(async (tx) => {
            const [record] = await tx
                .select()
                .from(customerOtp)
                .where(
                    and(
                        eq(customerOtp.customer_id, customerId),
                        eq(customerOtp.purpose, OTP_PURPOSES.EMAIL_CHANGE),
                        sql`lower(${customerOtp.email}) = ${email}`,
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
                customerId,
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

            const [emailOwner] = await tx
                .select({ id: customer.id })
                .from(customer)
                .where(
                    and(
                        sql`lower(${customer.email}) = ${email}`,
                        ne(customer.id, customerId),
                    ),
                )
                .limit(1)

            if (emailOwner) {
                return { kind: "conflict" }
            }

            await tx
                .update(customerOtp)
                .set({ verified_at: new Date() })
                .where(eq(customerOtp.id, record.id))

            await tx
                .update(customerOtp)
                .set({ invalidated_at: new Date() })
                .where(
                    and(
                        eq(customerOtp.customer_id, customerId),
                        eq(customerOtp.purpose, OTP_PURPOSES.EMAIL_CHANGE),
                        ne(customerOtp.id, record.id),
                        isNull(customerOtp.verified_at),
                        isNull(customerOtp.invalidated_at),
                    ),
                )

            const [updated] = await tx
                .update(customer)
                .set({ email })
                .where(eq(customer.id, customerId))
                .returning()

            // Existing sessions stay valid, but a parallel session on another
            // device is revoked after the account's login email changes.
            await tx
                .update(customerSession)
                .set({ revoked_at: new Date() })
                .where(
                    and(
                        eq(customerSession.customer_id, customerId),
                        ne(customerSession.id, req.customerSession.id),
                        isNull(customerSession.revoked_at),
                    ),
                )

            return { kind: "verified", customer: updated }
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

        if (outcome.kind === "conflict") {
            throw new CustomerAuthError(
                409,
                "This email address is already in use",
                { errors: { email: "This email address is already in use" } },
            )
        }

        return res.status(200).json({
            message: "Email address updated successfully",
            result: {
                customer: toCustomerDto(outcome.customer),
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to verify email address")
    }
}

const getOrderItemsByOrderIds = async (executor, orderIds) => {
    const grouped = new Map()

    if (orderIds.length === 0) {
        return grouped
    }

    const rows = await executor
        .select({
            order_id: orderItem.order_id,
            product_name: orderItem.product_name,
            product_image: orderItem.product_image,
            qty: orderItem.qty,
        })
        .from(orderItem)
        .where(inArray(orderItem.order_id, orderIds))
        .orderBy(asc(orderItem.id))

    for (const row of rows) {
        const list = grouped.get(row.order_id) ?? []
        list.push(row)
        grouped.set(row.order_id, list)
    }

    return grouped
}

const toOrderSummary = (row, items = []) => ({
    id: row.id,
    orderNumber: getOrderNumber(row.id),
    status: row.status,
    createdAt: row.created_id,
    total: Number(row.total) || 0,
    currency: "INR",
    // The current schema has no payment records. Expose an explicit null so
    // the UI can render "Not recorded" instead of inventing a status.
    paymentStatus: null,
    itemCount: items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0),
    items: items.slice(0, 3).map((item) => ({
        name: item.product_name,
        image: item.product_image,
        qty: item.qty,
    })),
})

const getDashboard = async (req, res) => {
    try {
        const customerId = req.customer.id
        const [stats] = await db
            .select({
                totalOrders: sql`count(*)::int`,
                totalSpent: sql`coalesce(sum(case when ${order.status} <> 'cancelled' then ${order.total} else 0 end), 0)::int`,
                latestOrderAt: sql`max(${order.created_id})`,
            })
            .from(order)
            .where(eq(order.customer_id, customerId))

        const recentRows = await db
            .select({
                id: order.id,
                status: order.status,
                total: order.total,
                created_id: order.created_id,
            })
            .from(order)
            .where(eq(order.customer_id, customerId))
            .orderBy(desc(order.created_id), desc(order.id))
            .limit(5)

        const itemsByOrder = await getOrderItemsByOrderIds(
            db,
            recentRows.map((row) => row.id),
        )
        const recentOrders = recentRows.map((row) =>
            toOrderSummary(row, itemsByOrder.get(row.id) ?? []),
        )

        return res.status(200).json({
            message: "getDashboard success",
            result: {
                customer: req.customer,
                stats: {
                    totalOrders: Number(stats?.totalOrders) || 0,
                    totalSpent: Number(stats?.totalSpent) || 0,
                    latestOrderStatus: recentOrders[0]?.status ?? null,
                    latestOrderAt: stats?.latestOrderAt ?? null,
                },
                recentOrders,
                account: {
                    memberSince: req.customer.createdAt,
                    status: req.customer.status,
                },
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load dashboard")
    }
}

const getOrders = async (req, res) => {
    try {
        const customerId = req.customer.id
        const pagination = getPagination(req.query)
        const where = eq(order.customer_id, customerId)

        const [rows, countRows] = await Promise.all([
            db
                .select({
                    id: order.id,
                    status: order.status,
                    total: order.total,
                    created_id: order.created_id,
                })
                .from(order)
                .where(where)
                .orderBy(desc(order.created_id), desc(order.id))
                .limit(pagination.limit)
                .offset((pagination.page - 1) * pagination.limit),
            db
                .select({ count: sql`count(*)::int` })
                .from(order)
                .where(where),
        ])

        const itemsByOrder = await getOrderItemsByOrderIds(
            db,
            rows.map((row) => row.id),
        )
        const total = Number(countRows[0]?.count) || 0

        return res.status(200).json({
            message: "getOrders success",
            result: {
                orders: rows.map((row) =>
                    toOrderSummary(row, itemsByOrder.get(row.id) ?? []),
                ),
                pagination: buildPagination(pagination, total),
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load orders")
    }
}

const getOrder = async (req, res) => {
    try {
        const id = parsePositiveInteger(req.params.id)

        if (!id) {
            throw new CustomerAuthError(400, "A valid order id is required")
        }

        const [row] = await db
            .select()
            .from(order)
            .where(
                and(
                    eq(order.id, id),
                    eq(order.customer_id, req.customer.id),
                ),
            )
            .limit(1)

        if (!row) {
            // A missing order and another customer's order intentionally return
            // the same response so order ids cannot be enumerated.
            throw new CustomerAuthError(404, "Order not found")
        }

        const itemRows = await db
            .select()
            .from(orderItem)
            .where(eq(orderItem.order_id, row.id))
            .orderBy(asc(orderItem.id))

        const items = itemRows.map((item) => ({
            id: item.id,
            productId: item.product_id,
            name: item.product_name,
            image: item.product_image,
            price: item.unit_price,
            originalPrice: item.original_price,
            qty: item.qty,
            lineTotal: item.line_total,
        }))
        const subtotal = Number(row.subtotal) || 0
        const discount = Number(row.discount) || 0

        return res.status(200).json({
            message: "getOrder success",
            result: {
                id: row.id,
                orderNumber: getOrderNumber(row.id),
                status: row.status,
                createdAt: row.created_id,
                items,
                customer: {
                    fullName: row.shipping_name ?? req.customer.name,
                    email: row.shipping_email ?? req.customer.email,
                    mobile: row.shipping_mobile ?? req.customer.mobile,
                    gender: row.shipping_gender ?? req.customer.gender,
                },
                shippingAddress: {
                    address: row.shipping_address ?? null,
                    city: row.shipping_city ?? null,
                    state: row.shipping_state ?? null,
                    pincode: row.shipping_pincode ?? null,
                },
                totals: {
                    subtotal,
                    discount,
                    itemsTotal: subtotal - discount,
                    shipping: Number(row.shipping) || 0,
                    tax: Number(row.tax) || 0,
                    total: Number(row.total) || 0,
                },
                payment: {
                    status: null,
                    method: null,
                    transactionReference: null,
                    available: false,
                },
                paymentStatus: null,
                currency: "INR",
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load order")
    }
}

module.exports = {
    getProfile,
    updateProfile,
    resendEmailChangeOtp,
    verifyEmailChange,
    getDashboard,
    getOrders,
    getOrder,
}
