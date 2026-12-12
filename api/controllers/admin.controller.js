const { and, asc, desc, eq, ilike, or, sql } = require("drizzle-orm");
const db = require("../config/db");
const { customer, order, orderItem, product } = require("../models");
const cloud = require("./../utils/cloud")
const { getOrderNumber } = require("../utils/order-number")

const USER_STATUSES = ["active", "blocked"]
const ORDER_STATUSES = [
    "placed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
]
// The original schema only uses the initial "placed" value. These are the
// allowed forward transitions for that lifecycle; terminal states cannot move.
const ORDER_STATUS_TRANSITIONS = {
    placed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
}
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50

class AdminError extends Error {
    constructor(status, message) {
        super(message)
        this.status = status
    }
}

const respondError = (res, error, fallbackMessage) => {
    if (error instanceof AdminError) {
        return res.status(error.status).json({ message: error.message })
    }

    console.error(error)
    return res.status(500).json({ message: fallbackMessage })
}

const cleanSearch = (value) => {
    if (typeof value !== "string") {
        return ""
    }

    return value.trim().slice(0, 100)
}

const escapeLikePattern = (value) => {
    return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_")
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

const parseStatusFilter = (value, allowedStatuses) => {
    if (value === undefined || value === null || value === "") {
        return null
    }

    if (typeof value !== "string") {
        throw new AdminError(400, "Invalid status filter")
    }

    const status = value.trim().toLowerCase()

    if (!status) {
        return null
    }

    if (!allowedStatuses.includes(status)) {
        throw new AdminError(400, "Invalid status filter")
    }

    return status
}

const toUserDto = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    mobile: row.mobile,
    status: row.status ?? "active",
    createdAt: row.created_at,
})

const toOrderSummaryDto = (row) => ({
    id: row.id,
    orderNumber: getOrderNumber(row.id),
    status: row.status,
    customer: {
        id: row.customerId,
        name: row.shippingName || row.accountName || "Guest",
        email: row.shippingEmail || row.accountEmail || null,
    },
    createdAt: row.createdAt,
    total: Number(row.total) || 0,
    // No payment records exist in the current schema. The field is exposed so
    // the admin UI can show an explicit "Not recorded" state.
    paymentStatus: null,
    availableTransitions: ORDER_STATUS_TRANSITIONS[row.status] ?? [],
})
const addProduct = async (req, res) => {
    try {
        const {
            name,
            price,
            size,
            color,
            gender,
            stock,
            category,
            material,
            brand,
        } = req.body


        if (!req.file) {
            return res.status(400).json({ message: "image required" })
        }
        // UPLOAD TO CLOUDINARY
        const { secure_url } = await cloud.uploader.upload(req.file.path)

        // insert into product values(....)
        await db.insert(product).values({ ...req.body, images: secure_url })

        return res.status(200).json({
            message: "addProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to addProduct"
        });
    }
};
const getProduct = async (req, res) => {
    try {
        // select * from product;
        const result = await db.select().from(product)
        return res.status(200).json({
            message: "getProduct success",
            result
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to getProduct"
        });
    }
};
const updateProduct = async (req, res) => {
    try {

        if (req.file) {
            const { secure_url } = await cloud.uploader.upload(req.file.path)
            req.body.images = secure_url
        }

        const { id } = req.params
        await db.update(product).set(req.body).where(eq(product.id, id))

        return res.status(200).json({
            message: "updateProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to updateProduct"
        });
    }
};
const deleteProduct = async (req, res) => {
    try {

        const { id } = req.params
        await db.delete(product).where(eq(product.id, id))
        return res.status(200).json({
            message: "deleteProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to deleteProduct"
        });
    }
};

const getUsers = async (req, res) => {
    try {
        const pagination = getPagination(req.query)
        const search = cleanSearch(req.query.search)
        const status = parseStatusFilter(req.query.status, USER_STATUSES)
        const conditions = []

        if (status) {
            conditions.push(eq(customer.status, status))
        }

        if (search) {
            const pattern = `%${escapeLikePattern(search)}%`

            conditions.push(
                or(
                    ilike(customer.name, pattern),
                    ilike(customer.email, pattern),
                    ilike(customer.mobile, pattern),
                ),
            )
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined
        const [rows, countRows] = await Promise.all([
            db
                .select({
                    id: customer.id,
                    name: customer.name,
                    email: customer.email,
                    mobile: customer.mobile,
                    status: customer.status,
                    created_at: customer.created_at,
                })
                .from(customer)
                .where(where)
                .orderBy(desc(customer.created_at), desc(customer.id))
                .limit(pagination.limit)
                .offset((pagination.page - 1) * pagination.limit),
            db
                .select({ count: sql`count(*)::int` })
                .from(customer)
                .where(where),
        ])
        const total = Number(countRows[0]?.count) || 0
        const totalPages = total === 0 ? 0 : Math.ceil(total / pagination.limit)

        return res.status(200).json({
            message: "getUsers success",
            result: {
                users: rows.map(toUserDto),
                pagination: {
                    page: pagination.page,
                    limit: pagination.limit,
                    total,
                    totalPages,
                    hasNextPage: pagination.page < totalPages,
                    hasPreviousPage: pagination.page > 1,
                },
                filters: {
                    search,
                    status: status ?? "",
                },
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to getUsers")
    }
}

const getUser = async (req, res) => {
    try {
        const id = parsePositiveInteger(req.params.id)

        if (!id) {
            throw new AdminError(400, "A valid user id is required")
        }

        const [row] = await db
            .select({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                address: customer.address,
                city: customer.city,
                state: customer.state,
                pincode: customer.pincode,
                gender: customer.gender,
                status: customer.status,
                created_at: customer.created_at,
            })
            .from(customer)
            .where(eq(customer.id, id))
            .limit(1)

        if (!row) {
            throw new AdminError(404, "User not found")
        }

        const [stats] = await db
            .select({
                orderCount: sql`count(*)::int`,
                lastOrderAt: sql`max(${order.created_id})`,
            })
            .from(order)
            .where(eq(order.customer_id, id))

        return res.status(200).json({
            message: "getUser success",
            result: {
                ...toUserDto(row),
                address: row.address,
                city: row.city,
                state: row.state,
                pincode: row.pincode,
                gender: row.gender,
                orderCount: Number(stats?.orderCount) || 0,
                lastOrderAt: stats?.lastOrderAt ?? null,
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to getUser")
    }
}

const updateUserStatus = async (req, res) => {
    try {
        const id = parsePositiveInteger(req.params.id)

        if (!id) {
            throw new AdminError(400, "A valid user id is required")
        }

        const status =
            typeof req.body?.status === "string"
                ? req.body.status.trim().toLowerCase()
                : ""

        if (!USER_STATUSES.includes(status)) {
            throw new AdminError(
                400,
                "Status must be either active or blocked",
            )
        }

        // This endpoint only targets customer accounts; admin accounts cannot
        // change their own status through it. Rows are updated, never deleted.
        const [updated] = await db
            .update(customer)
            .set({ status })
            .where(eq(customer.id, id))
            .returning({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                status: customer.status,
                created_at: customer.created_at,
            })

        if (!updated) {
            throw new AdminError(404, "User not found")
        }

        return res.status(200).json({
            message:
                status === "blocked"
                    ? "User blocked successfully"
                    : "User unblocked successfully",
            result: toUserDto(updated),
        })
    } catch (error) {
        return respondError(res, error, "unable to update user status")
    }
}

const buildOrderWhere = ({ search, status }) => {
    const conditions = []

    if (status) {
        conditions.push(eq(order.status, status))
    }

    if (search) {
        const pattern = `%${escapeLikePattern(search)}%`
        const searchConditions = [
            ilike(order.shipping_name, pattern),
            ilike(order.shipping_email, pattern),
            ilike(order.shipping_mobile, pattern),
            ilike(customer.name, pattern),
            ilike(customer.email, pattern),
            ilike(customer.mobile, pattern),
        ]
        const orderNumberMatch = search.match(/^ord-?0*(\d+)$/i)
        const numericSearch = /^\d+$/.test(search) ? Number(search) : null
        const orderId = orderNumberMatch
            ? Number(orderNumberMatch[1])
            : numericSearch

        if (Number.isSafeInteger(orderId) && orderId > 0) {
            searchConditions.push(eq(order.id, orderId))
        }

        conditions.push(or(...searchConditions))
    }

    return conditions.length > 0 ? and(...conditions) : undefined
}

const getOrders = async (req, res) => {
    try {
        const pagination = getPagination(req.query)
        const search = cleanSearch(req.query.search)
        const status = parseStatusFilter(req.query.status, ORDER_STATUSES)
        const where = buildOrderWhere({ search, status })
        const [rows, countRows] = await Promise.all([
            db
                .select({
                    id: order.id,
                    status: order.status,
                    customerId: order.customer_id,
                    shippingName: order.shipping_name,
                    shippingEmail: order.shipping_email,
                    accountName: customer.name,
                    accountEmail: customer.email,
                    total: order.total,
                    createdAt: order.created_id,
                })
                .from(order)
                .leftJoin(customer, eq(order.customer_id, customer.id))
                .where(where)
                .orderBy(desc(order.created_id), desc(order.id))
                .limit(pagination.limit)
                .offset((pagination.page - 1) * pagination.limit),
            db
                .select({ count: sql`count(*)::int` })
                .from(order)
                .leftJoin(customer, eq(order.customer_id, customer.id))
                .where(where),
        ])
        const total = Number(countRows[0]?.count) || 0
        const totalPages = total === 0 ? 0 : Math.ceil(total / pagination.limit)

        return res.status(200).json({
            message: "getOrders success",
            result: {
                orders: rows.map(toOrderSummaryDto),
                pagination: {
                    page: pagination.page,
                    limit: pagination.limit,
                    total,
                    totalPages,
                    hasNextPage: pagination.page < totalPages,
                    hasPreviousPage: pagination.page > 1,
                },
                filters: {
                    search,
                    status: status ?? "",
                },
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to getOrders")
    }
}

const buildOrderDetail = async (executor, orderId) => {
    const [row] = await executor
        .select({
            id: order.id,
            status: order.status,
            customerId: order.customer_id,
            createdAt: order.created_id,
            subtotal: order.subtotal,
            discount: order.discount,
            shipping: order.shipping,
            tax: order.tax,
            total: order.total,
            shippingName: order.shipping_name,
            shippingEmail: order.shipping_email,
            shippingMobile: order.shipping_mobile,
            shippingAddress: order.shipping_address,
            shippingCity: order.shipping_city,
            shippingState: order.shipping_state,
            shippingPincode: order.shipping_pincode,
            shippingGender: order.shipping_gender,
            accountName: customer.name,
            accountEmail: customer.email,
            accountMobile: customer.mobile,
            accountStatus: customer.status,
            accountCreatedAt: customer.created_at,
        })
        .from(order)
        .leftJoin(customer, eq(order.customer_id, customer.id))
        .where(eq(order.id, orderId))
        .limit(1)

    if (!row) {
        return null
    }

    const itemRows = await executor
        .select()
        .from(orderItem)
        .where(eq(orderItem.order_id, orderId))
        .orderBy(asc(orderItem.id))

    const items = itemRows.map((item) => {
        const qty = Math.max(0, Number(item.qty) || 0)
        const unitPrice = Number(item.unit_price) || 0
        const originalPrice =
            item.original_price === null ? null : Number(item.original_price)
        const comparisonPrice =
            originalPrice !== null && originalPrice > unitPrice
                ? originalPrice
                : unitPrice
        const lineSubtotal = comparisonPrice * qty
        const lineTotal = Number(item.line_total) || 0

        return {
            id: item.id,
            productId: item.product_id,
            name: item.product_name,
            image: item.product_image,
            unitPrice,
            originalPrice,
            qty,
            lineSubtotal,
            lineDiscount: Math.max(0, lineSubtotal - lineTotal),
            lineTotal,
        }
    })

    const subtotal = Number(row.subtotal) || 0
    const discount = Number(row.discount) || 0

    return {
        id: row.id,
        orderNumber: getOrderNumber(row.id),
        status: row.status,
        availableTransitions: ORDER_STATUS_TRANSITIONS[row.status] ?? [],
        createdAt: row.createdAt,
        customer: {
            id: row.customerId,
            name: row.shippingName || row.accountName || "Guest",
            email: row.shippingEmail || row.accountEmail || null,
            mobile: row.shippingMobile || row.accountMobile || null,
            gender: row.shippingGender ?? null,
            accountStatus: row.accountStatus ?? null,
            accountCreatedAt: row.accountCreatedAt ?? null,
        },
        shippingAddress: {
            name: row.shippingName ?? null,
            address: row.shippingAddress ?? null,
            city: row.shippingCity ?? null,
            state: row.shippingState ?? null,
            pincode: row.shippingPincode ?? null,
        },
        items,
        totals: {
            subtotal,
            discount,
            itemsTotal: subtotal - discount,
            shipping: Number(row.shipping) || 0,
            tax: Number(row.tax) || 0,
            total: Number(row.total) || 0,
        },
        // Payment details are intentionally not fabricated: the schema has no
        // payment table, method or transaction reference.
        payment: {
            status: null,
            method: null,
            transactionReference: null,
            available: false,
        },
        currency: "INR",
    }
}

const getOrder = async (req, res) => {
    try {
        const id = parsePositiveInteger(req.params.id)

        if (!id) {
            throw new AdminError(400, "A valid order id is required")
        }

        const result = await buildOrderDetail(db, id)

        if (!result) {
            throw new AdminError(404, "Order not found")
        }

        return res.status(200).json({
            message: "getOrder success",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to getOrder")
    }
}

const updateOrderStatus = async (req, res) => {
    try {
        const id = parsePositiveInteger(req.params.id)

        if (!id) {
            throw new AdminError(400, "A valid order id is required")
        }

        const status =
            typeof req.body?.status === "string"
                ? req.body.status.trim().toLowerCase()
                : ""

        if (!ORDER_STATUSES.includes(status)) {
            throw new AdminError(
                400,
                `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
            )
        }

        const result = await db.transaction(async (tx) => {
            const [existing] = await tx
                .select({ id: order.id, status: order.status })
                .from(order)
                .where(eq(order.id, id))
                .limit(1)
                .for("update")

            if (!existing) {
                throw new AdminError(404, "Order not found")
            }

            if (existing.status === status) {
                throw new AdminError(
                    400,
                    `Order is already ${existing.status}`,
                )
            }

            const allowed =
                ORDER_STATUS_TRANSITIONS[existing.status] ?? []

            if (!allowed.includes(status)) {
                throw new AdminError(
                    409,
                    `Cannot change order status from ${existing.status} to ${status}`,
                )
            }

            await tx
                .update(order)
                .set({ status })
                .where(eq(order.id, id))

            return buildOrderDetail(tx, id)
        })

        if (!result) {
            throw new AdminError(404, "Order not found")
        }

        return res.status(200).json({
            message: "Order status updated successfully",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to update order status")
    }
}

module.exports = {
    addProduct,
    getProduct,
    updateProduct,
    deleteProduct,
    getUsers,
    getUser,
    updateUserStatus,
    getOrders,
    getOrder,
    updateOrderStatus,
};