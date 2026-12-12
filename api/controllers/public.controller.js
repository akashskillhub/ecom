const {
    and,
    asc,
    desc,
    eq,
    gte,
    ilike,
    ne,
    or,
    sql,
} = require("drizzle-orm")
const crypto = require("crypto")
const db = require("../config/db")
const config = require("../config")
const {
    cart,
    cartItem,
    customer,
    order,
    orderItem,
    product,
} = require("../models")
const { getOrderNumber } = require("../utils/order-number")

const CART_COOKIE = "public_cart"
const CART_COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000
const MAX_ITEM_QTY = 99
const DEFAULT_PAGE_SIZE = 12
const MAX_PAGE_SIZE = 48
const ACTIVE_STATUS = "active"
const ALLOWED_SORTS = ["newest", "price-asc", "price-desc", "name-asc"]
const CUSTOMER_GENDERS = ["Male", "Female", "Other"]

// The existing database has no shipping or tax configuration. The API still
// returns these fields so the storefront totals come from one server response.
const SHIPPING_CHARGE = 0
const TAX_CHARGE = 0

class PublicError extends Error {
    constructor(status, message, details) {
        super(message)
        this.status = status
        this.details = details
    }
}

const respondError = (res, error, fallbackMessage) => {
    if (error instanceof PublicError) {
        const body = { message: error.message }

        if (error.details) {
            body.errors = error.details
        }

        return res.status(error.status).json(body)
    }

    console.error(error)
    return res.status(500).json({ message: fallbackMessage })
}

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

const parseQuantity = (value, max = MAX_ITEM_QTY) => {
    const parsed = parsePositiveInteger(value)

    if (parsed === null || parsed > max) {
        return null
    }

    return parsed
}

const escapeLikePattern = (value) => {
    return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_")
}

const slugify = (value) => {
    return String(value)
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80)
}

const getPublicSlug = (item) => {
    if (typeof item.slug === "string" && item.slug.trim()) {
        return item.slug.trim()
    }

    return `${slugify(item.name) || "product"}-${item.id}`
}

const splitImages = (value) => {
    if (Array.isArray(value)) {
        return value.filter((image) => typeof image === "string" && image.trim())
    }

    if (typeof value !== "string" || !value.trim()) {
        return []
    }

    const trimmed = value.trim()

    if (trimmed.startsWith("[")) {
        try {
            const parsed = JSON.parse(trimmed)

            if (Array.isArray(parsed)) {
                return parsed.filter(
                    (image) => typeof image === "string" && image.trim(),
                )
            }
        } catch {
            // Fall through to the newline/comma parser for legacy values.
        }
    }

    return trimmed
        .split(/[\n,]+/)
        .map((image) => image.trim())
        .filter(Boolean)
}

const truncate = (value, maxLength) => {
    if (value.length <= maxLength) {
        return value
    }

    return `${value.slice(0, maxLength - 1).trimEnd()}…`
}

const getShortDescription = (item) => {
    const description = cleanMultiline(item.description, 400)

    if (description) {
        return truncate(description, 160)
    }

    return [item.brand, item.category, item.material, item.color]
        .filter(Boolean)
        .join(" · ")
}

const getFullDescription = (item) => {
    const description = cleanMultiline(item.description, 4000)

    if (description) {
        return description
    }

    const details = [
        item.brand ? `by ${item.brand}` : "",
        item.category,
        item.material ? `made from ${item.material}` : "",
        item.color ? `in ${item.color}` : "",
        item.size ? `size ${item.size}` : "",
    ].filter(Boolean)

    return `${item.name}${details.length ? ` — ${details.join(", ")}` : ""}.`
}

const getPricing = (item) => {
    const price = Number(item.price)
    const rawOriginalPrice = Number(item.original_price)
    const originalPrice =
        Number.isFinite(rawOriginalPrice) && rawOriginalPrice > price
            ? rawOriginalPrice
            : null
    const discountPercentage = originalPrice
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0

    return { price, originalPrice, discountPercentage }
}

const toProductDto = (item, { detail = false } = {}) => {
    const images = splitImages(item.images)
    const { price, originalPrice, discountPercentage } = getPricing(item)
    const stock = Math.max(0, Number(item.stock) || 0)

    const dto = {
        id: item.id,
        slug: getPublicSlug(item),
        name: item.name,
        shortDescription: getShortDescription(item),
        images,
        image: images[0] ?? null,
        price,
        originalPrice,
        discountPercentage,
        category: item.category,
        brand: item.brand,
        size: item.size,
        color: item.color,
        gender: item.gender,
        material: item.material,
        stock,
        inStock: stock > 0,
        featured: Boolean(item.featured),
    }

    if (detail) {
        dto.description = getFullDescription(item)
        dto.attributes = {
            brand: item.brand,
            category: item.category,
            material: item.material,
            color: item.color,
            size: item.size,
            gender: item.gender,
        }
    }

    return dto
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

const getFilters = (query) => {
    const search = cleanText(query.search, 100)
    const category = cleanText(query.category, 100)
    const sort = ALLOWED_SORTS.includes(query.sort) ? query.sort : "newest"

    return { search, category, sort }
}

const buildProductWhere = ({ search, category }) => {
    const conditions = [eq(product.status, ACTIVE_STATUS)]

    if (category) {
        conditions.push(eq(product.category, category))
    }

    if (search) {
        const pattern = `%${escapeLikePattern(search)}%`

        conditions.push(
            or(
                ilike(product.name, pattern),
                ilike(product.brand, pattern),
                ilike(product.category, pattern),
                ilike(product.description, pattern),
            ),
        )
    }

    return and(...conditions)
}

const getProductOrderBy = (sort) => {
    switch (sort) {
        case "price-asc":
            return [asc(product.price), asc(product.id)]
        case "price-desc":
            return [desc(product.price), asc(product.id)]
        case "name-asc":
            return [asc(product.name), asc(product.id)]
        default:
            return [desc(product.id)]
    }
}

const listProducts = async ({ filters, pagination }) => {
    const where = buildProductWhere(filters)
    const [rows, countRows] = await Promise.all([
        db
            .select()
            .from(product)
            .where(where)
            .orderBy(...getProductOrderBy(filters.sort))
            .limit(pagination.limit)
            .offset((pagination.page - 1) * pagination.limit),
        db
            .select({ count: sql`count(*)::int` })
            .from(product)
            .where(where),
    ])
    const total = Number(countRows[0]?.count) || 0
    const totalPages = total === 0 ? 0 : Math.ceil(total / pagination.limit)

    return {
        products: rows.map((item) => toProductDto(item)),
        pagination: {
            page: pagination.page,
            limit: pagination.limit,
            total,
            totalPages,
            hasNextPage: pagination.page < totalPages,
            hasPreviousPage: pagination.page > 1,
        },
        filters,
    }
}

const getCategories = async () => {
    const rows = await db
        .select({
            name: product.category,
            count: sql`count(*)::int`,
        })
        .from(product)
        .where(eq(product.status, ACTIVE_STATUS))
        .groupBy(product.category)
        .orderBy(asc(product.category))

    return rows.map((row) => ({
        name: row.name,
        count: Number(row.count) || 0,
    }))
}

const getFeaturedProducts = async () => {
    const rows = await db
        .select()
        .from(product)
        .where(
            and(
                eq(product.status, ACTIVE_STATUS),
                eq(product.featured, true),
            ),
        )
        .orderBy(desc(product.id))
        .limit(8)

    return rows.map((item) => toProductDto(item))
}

const getHome = async (req, res) => {
    try {
        const filters = getFilters(req.query)
        const pagination = getPagination(req.query)
        const [listing, categories, featured] = await Promise.all([
            listProducts({ filters, pagination }),
            getCategories(),
            getFeaturedProducts(),
        ])

        return res.status(200).json({
            message: "home success",
            result: {
                ...listing,
                categories,
                featured,
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load storefront")
    }
}

const getProducts = async (req, res) => {
    try {
        const filters = getFilters(req.query)
        const pagination = getPagination(req.query)
        const result = await listProducts({ filters, pagination })

        return res.status(200).json({
            message: "getProducts success",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to load products")
    }
}

const findActiveProduct = async (value) => {
    let [row] = await db
        .select()
        .from(product)
        .where(
            and(
                eq(product.status, ACTIVE_STATUS),
                eq(product.slug, value),
            ),
        )
        .limit(1)

    if (row) {
        return row
    }

    if (/^\d+$/.test(value)) {
        ;[row] = await db
            .select()
            .from(product)
            .where(
                and(
                    eq(product.status, ACTIVE_STATUS),
                    eq(product.id, Number(value)),
                ),
            )
            .limit(1)

        if (row) {
            return row
        }
    }

    const idMatch = value.match(/-(\d+)$/)

    if (idMatch) {
        ;[row] = await db
            .select()
            .from(product)
            .where(
                and(
                    eq(product.status, ACTIVE_STATUS),
                    eq(product.id, Number(idMatch[1])),
                ),
            )
            .limit(1)
    }

    return row ?? null
}

const getProductBySlug = async (req, res) => {
    try {
        const value = typeof req.params.slug === "string"
            ? req.params.slug.trim()
            : ""

        if (!value || value.length > 200) {
            throw new PublicError(404, "Product not found")
        }

        const item = await findActiveProduct(value)

        if (!item) {
            throw new PublicError(404, "Product not found")
        }

        const relatedRows = await db
            .select()
            .from(product)
            .where(
                and(
                    eq(product.status, ACTIVE_STATUS),
                    eq(product.category, item.category),
                    ne(product.id, item.id),
                ),
            )
            .orderBy(desc(product.id))
            .limit(4)

        return res.status(200).json({
            message: "getProduct success",
            result: {
                product: toProductDto(item, { detail: true }),
                related: relatedRows.map((related) => toProductDto(related)),
            },
        })
    } catch (error) {
        return respondError(res, error, "unable to load product")
    }
}

const getCartCookieOptions = () => ({
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: config.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
})

const getCartToken = (req) => {
    const token = req.cookies?.[CART_COOKIE]

    return typeof token === "string" && token.trim() ? token.trim() : null
}

const getCartByToken = async (token) => {
    if (!token) {
        return null
    }

    const [row] = await db
        .select()
        .from(cart)
        .where(eq(cart.token, token))
        .limit(1)

    return row ?? null
}

const getEmptyCartSummary = () => ({
    itemCount: 0,
    subtotal: 0,
    discount: 0,
    itemsTotal: 0,
    shipping: 0,
    tax: 0,
    total: 0,
    hasStockIssue: false,
    canCheckout: false,
    currency: "INR",
})

const getEmptyCartResult = () => ({
    items: [],
    summary: getEmptyCartSummary(),
})

const buildCartResult = async (cartId) => {
    const rows = await db
        .select({
            itemId: cartItem.id,
            qty: cartItem.qty,
            productId: product.id,
            name: product.name,
            images: product.images,
            price: product.price,
            original_price: product.original_price,
            slug: product.slug,
            stock: product.stock,
            status: product.status,
            category: product.category,
        })
        .from(cartItem)
        .innerJoin(product, eq(cartItem.product_id, product.id))
        .where(eq(cartItem.cart_id, cartId))
        .orderBy(asc(cartItem.id))

    const items = rows.map((row) => {
        const images = splitImages(row.images)
        const { price, originalPrice, discountPercentage } = getPricing(row)
        const qty = Math.max(0, Number(row.qty) || 0)
        const stock = Math.max(0, Number(row.stock) || 0)
        const isActive = row.status === ACTIVE_STATUS
        let availability = "in-stock"

        if (!isActive) {
            availability = "unavailable"
        } else if (stock <= 0) {
            availability = "out-of-stock"
        } else if (stock < qty) {
            availability = "insufficient-stock"
        }

        const lineSubtotal = (originalPrice ?? price) * qty
        const lineTotal = price * qty

        return {
            id: row.itemId,
            productId: row.productId,
            slug: getPublicSlug({ ...row, id: row.productId }),
            name: row.name,
            image: images[0] ?? null,
            images,
            price,
            originalPrice,
            discountPercentage,
            qty,
            stock,
            available: availability === "in-stock",
            availability,
            lineSubtotal,
            lineDiscount: lineSubtotal - lineTotal,
            lineTotal,
            category: row.category,
        }
    })

    const subtotal = items.reduce((sum, item) => sum + item.lineSubtotal, 0)
    const itemsTotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
    const discount = subtotal - itemsTotal
    const itemCount = items.reduce((sum, item) => sum + item.qty, 0)
    const hasStockIssue = items.some((item) => !item.available)
    const shipping = items.length > 0 ? SHIPPING_CHARGE : 0
    const tax = items.length > 0 ? TAX_CHARGE : 0

    return {
        items,
        summary: {
            itemCount,
            subtotal,
            discount,
            itemsTotal,
            shipping,
            tax,
            total: itemsTotal + shipping + tax,
            hasStockIssue,
            canCheckout: items.length > 0 && !hasStockIssue,
            currency: "INR",
        },
    }
}

const getCart = async (req, res) => {
    try {
        const token = getCartToken(req)

        if (!token) {
            return res.status(200).json({
                message: "getCart success",
                result: getEmptyCartResult(),
            })
        }

        const cartRow = await getCartByToken(token)

        if (!cartRow) {
            const { maxAge: _maxAge, ...clearOptions } =
                getCartCookieOptions()
            res.clearCookie(CART_COOKIE, clearOptions)
            return res.status(200).json({
                message: "getCart success",
                result: getEmptyCartResult(),
            })
        }

        const result = await buildCartResult(cartRow.id)

        return res.status(200).json({
            message: "getCart success",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to load cart")
    }
}

const addToCart = async (req, res) => {
    try {
        const productId = parsePositiveInteger(req.body?.productId)
        const qty = parseQuantity(req.body?.qty ?? 1)

        if (!productId) {
            throw new PublicError(400, "A valid product is required")
        }

        if (!qty) {
            throw new PublicError(400, "Quantity must be between 1 and 99")
        }

        const [selectedProduct] = await db
            .select()
            .from(product)
            .where(eq(product.id, productId))
            .limit(1)

        if (!selectedProduct || selectedProduct.status !== ACTIVE_STATUS) {
            throw new PublicError(404, "Product is not available")
        }

        const stock = Math.max(0, Number(selectedProduct.stock) || 0)

        if (stock <= 0) {
            throw new PublicError(409, "This product is out of stock")
        }

        if (qty > stock) {
            throw new PublicError(
                409,
                `Only ${stock} item${stock === 1 ? "" : "s"} available`,
            )
        }

        const token = getCartToken(req)

        const transactionResult = await db.transaction(async (tx) => {
            let cartRow = null

            if (token) {
                ;[cartRow] = await tx
                    .select()
                    .from(cart)
                    .where(eq(cart.token, token))
                    .limit(1)
                    .for("update")
            }

            if (!cartRow) {
                const newToken = crypto.randomBytes(32).toString("hex")
                ;[cartRow] = await tx
                    .insert(cart)
                    .values({ token: newToken })
                    .returning()
            }

            const [existingItem] = await tx
                .select()
                .from(cartItem)
                .where(
                    and(
                        eq(cartItem.cart_id, cartRow.id),
                        eq(cartItem.product_id, productId),
                    ),
                )
                .limit(1)

            const nextQty = (existingItem?.qty ?? 0) + qty

            if (nextQty > stock) {
                throw new PublicError(
                    409,
                    `Only ${stock} item${stock === 1 ? "" : "s"} available`,
                )
            }

            if (existingItem) {
                await tx
                    .update(cartItem)
                    .set({ qty: nextQty, updated_at: new Date() })
                    .where(eq(cartItem.id, existingItem.id))
            } else {
                await tx.insert(cartItem).values({
                    cart_id: cartRow.id,
                    product_id: productId,
                    qty,
                })
            }

            await tx
                .update(cart)
                .set({ updated_at: new Date() })
                .where(eq(cart.id, cartRow.id))

            return { cartId: cartRow.id, token: cartRow.token }
        })

        res.cookie(
            CART_COOKIE,
            transactionResult.token,
            getCartCookieOptions(),
        )

        const result = await buildCartResult(transactionResult.cartId)

        return res.status(200).json({
            message: "Product added to cart",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to add product to cart")
    }
}

const updateCartItem = async (req, res) => {
    try {
        const itemId = parsePositiveInteger(req.params.itemId)
        const qty = parseQuantity(req.body?.qty)

        if (!itemId) {
            throw new PublicError(400, "A valid cart item is required")
        }

        if (!qty) {
            throw new PublicError(400, "Quantity must be between 1 and 99")
        }

        const token = getCartToken(req)
        const cartRow = await getCartByToken(token)

        if (!cartRow) {
            throw new PublicError(404, "Cart item not found")
        }

        const [row] = await db
            .select({
                itemId: cartItem.id,
                productName: product.name,
                stock: product.stock,
                status: product.status,
            })
            .from(cartItem)
            .innerJoin(product, eq(cartItem.product_id, product.id))
            .where(
                and(
                    eq(cartItem.id, itemId),
                    eq(cartItem.cart_id, cartRow.id),
                ),
            )
            .limit(1)

        if (!row) {
            throw new PublicError(404, "Cart item not found")
        }

        if (row.status !== ACTIVE_STATUS) {
            throw new PublicError(409, "This product is no longer available")
        }

        const stock = Math.max(0, Number(row.stock) || 0)

        if (qty > stock) {
            throw new PublicError(
                409,
                `Only ${stock} item${stock === 1 ? "" : "s"} available`,
            )
        }

        await db
            .update(cartItem)
            .set({ qty, updated_at: new Date() })
            .where(
                and(
                    eq(cartItem.id, itemId),
                    eq(cartItem.cart_id, cartRow.id),
                ),
            )

        await db
            .update(cart)
            .set({ updated_at: new Date() })
            .where(eq(cart.id, cartRow.id))

        const result = await buildCartResult(cartRow.id)

        return res.status(200).json({
            message: "Cart updated",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to update cart")
    }
}

const removeCartItem = async (req, res) => {
    try {
        const itemId = parsePositiveInteger(req.params.itemId)

        if (!itemId) {
            throw new PublicError(400, "A valid cart item is required")
        }

        const token = getCartToken(req)
        const cartRow = await getCartByToken(token)

        if (!cartRow) {
            throw new PublicError(404, "Cart item not found")
        }

        const deleted = await db
            .delete(cartItem)
            .where(
                and(
                    eq(cartItem.id, itemId),
                    eq(cartItem.cart_id, cartRow.id),
                ),
            )
            .returning({ id: cartItem.id })

        if (deleted.length === 0) {
            throw new PublicError(404, "Cart item not found")
        }

        await db
            .update(cart)
            .set({ updated_at: new Date() })
            .where(eq(cart.id, cartRow.id))

        const result = await buildCartResult(cartRow.id)

        return res.status(200).json({
            message: "Item removed from cart",
            result,
        })
    } catch (error) {
        return respondError(res, error, "unable to remove cart item")
    }
}

const validateOrderInput = (body) => {
    const errors = {}
    const fullName = cleanText(body?.fullName ?? body?.name, 120)
    const email = cleanText(body?.email, 254).toLowerCase()
    const mobile = cleanMobile(body?.mobile)
    const address = cleanMultiline(body?.address, 500)
    const city = cleanText(body?.city, 100)
    const state = cleanText(body?.state, 100)
    const pincode = cleanText(body?.pincode, 10)
    const genderInput = cleanText(body?.gender, 20).toLowerCase()
    const gender = genderInput
        ? genderInput.charAt(0).toUpperCase() + genderInput.slice(1)
        : ""

    if (fullName.length < 2) {
        errors.fullName = "Enter your full name"
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Enter a valid email address"
    }

    if (!/^\+?\d{7,15}$/.test(mobile)) {
        errors.mobile = "Enter a valid mobile number"
    }

    if (address.length < 5) {
        errors.address = "Enter your shipping address"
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
        throw new PublicError(
            400,
            "Please correct the highlighted fields",
            errors,
        )
    }

    return {
        fullName,
        email,
        mobile,
        address,
        city,
        state,
        pincode,
        gender,
    }
}

const getIdempotencyKey = (req) => {
    const rawKey = req.get("Idempotency-Key")

    if (!rawKey) {
        return null
    }

    const key = rawKey.trim()

    if (!/^[A-Za-z0-9_-]{8,100}$/.test(key)) {
        throw new PublicError(400, "Invalid Idempotency-Key header")
    }

    return key
}

const buildOrderConfirmation = async (executor, orderId) => {
    const [orderRow] = await executor
        .select()
        .from(order)
        .where(eq(order.id, orderId))
        .limit(1)

    if (!orderRow) {
        return null
    }

    const itemRows = await executor
        .select()
        .from(orderItem)
        .where(eq(orderItem.order_id, orderId))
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
    const itemsTotal = orderRow.subtotal - orderRow.discount

    return {
        id: orderRow.id,
        orderNumber: getOrderNumber(orderRow.id),
        status: orderRow.status,
        createdAt: orderRow.created_id,
        items,
        customer: {
            fullName: orderRow.shipping_name,
            email: orderRow.shipping_email,
            mobile: orderRow.shipping_mobile,
            gender: orderRow.shipping_gender ?? null,
        },
        shippingAddress: {
            address: orderRow.shipping_address,
            city: orderRow.shipping_city,
            state: orderRow.shipping_state,
            pincode: orderRow.shipping_pincode,
        },
        totals: {
            subtotal: orderRow.subtotal,
            discount: orderRow.discount,
            itemsTotal,
            shipping: orderRow.shipping,
            tax: orderRow.tax,
            total: orderRow.total,
        },
        currency: "INR",
    }
}

const getExistingOrderConfirmation = async (idempotencyKey) => {
    const [existingOrder] = await db
        .select({ id: order.id })
        .from(order)
        .where(eq(order.idempotency_key, idempotencyKey))
        .limit(1)

    if (!existingOrder) {
        return null
    }

    return buildOrderConfirmation(db, existingOrder.id)
}

const createOrder = async (req, res) => {
    let idempotencyKey = null

    try {
        const customerInput = validateOrderInput(req.body)
        idempotencyKey = getIdempotencyKey(req)
        const token = getCartToken(req)

        if (!token) {
            throw new PublicError(400, "Your cart is empty")
        }

        const transactionResult = await db.transaction(async (tx) => {
            if (idempotencyKey) {
                const [existingOrder] = await tx
                    .select({ id: order.id })
                    .from(order)
                    .where(eq(order.idempotency_key, idempotencyKey))
                    .limit(1)

                if (existingOrder) {
                    return {
                        order: await buildOrderConfirmation(
                            tx,
                            existingOrder.id,
                        ),
                        duplicate: true,
                    }
                }
            }

            const [cartRow] = await tx
                .select()
                .from(cart)
                .where(eq(cart.token, token))
                .limit(1)
                .for("update")

            if (!cartRow) {
                throw new PublicError(400, "Your cart is empty")
            }

            const rows = await tx
                .select({
                    itemId: cartItem.id,
                    qty: cartItem.qty,
                    productId: product.id,
                    name: product.name,
                    image: product.images,
                    price: product.price,
                    original_price: product.original_price,
                    stock: product.stock,
                    status: product.status,
                })
                .from(cartItem)
                .innerJoin(product, eq(cartItem.product_id, product.id))
                .where(eq(cartItem.cart_id, cartRow.id))
                .orderBy(asc(cartItem.id))
                .for("update", { of: product })

            if (rows.length === 0) {
                throw new PublicError(400, "Your cart is empty")
            }

            const items = rows.map((row) => {
                const qty = Math.max(0, Number(row.qty) || 0)
                const stock = Math.max(0, Number(row.stock) || 0)

                if (row.status !== ACTIVE_STATUS) {
                    throw new PublicError(
                        409,
                        `${row.name} is no longer available. Please update your cart.`,
                    )
                }

                if (qty < 1) {
                    throw new PublicError(
                        409,
                        "One of the items in your cart has an invalid quantity.",
                    )
                }

                if (stock < qty) {
                    throw new PublicError(
                        409,
                        `${row.name} has only ${stock} item${stock === 1 ? "" : "s"} left. Please update your cart.`,
                    )
                }

                const { price, originalPrice } = getPricing(row)

                return {
                    productId: row.productId,
                    name: row.name,
                    image: splitImages(row.image)[0] ?? null,
                    price,
                    originalPrice,
                    qty,
                    lineSubtotal: (originalPrice ?? price) * qty,
                    lineTotal: price * qty,
                }
            })

            const subtotal = items.reduce(
                (sum, item) => sum + item.lineSubtotal,
                0,
            )
            const itemsTotal = items.reduce(
                (sum, item) => sum + item.lineTotal,
                0,
            )
            const discount = subtotal - itemsTotal
            const shipping = SHIPPING_CHARGE
            const tax = TAX_CHARGE
            const total = itemsTotal + shipping + tax

            const [customerByEmail] = await tx
                .select()
                .from(customer)
                .where(eq(customer.email, customerInput.email))
                .limit(1)

            let customerRow = customerByEmail ?? null

            if (!customerRow) {
                const [customerByMobile] = await tx
                    .select()
                    .from(customer)
                    .where(eq(customer.mobile, customerInput.mobile))
                    .limit(1)

                customerRow = customerByMobile ?? null
            }

            if (customerRow?.status === "blocked") {
                throw new PublicError(
                    403,
                    "This account has been blocked. Please contact support.",
                )
            }

            let customerId = customerRow?.id ?? null

            if (!customerId) {
                const [createdCustomer] = await tx
                    .insert(customer)
                    .values({
                        name: customerInput.fullName,
                        email: customerInput.email,
                        mobile: customerInput.mobile,
                        address: customerInput.address,
                        city: customerInput.city,
                        state: customerInput.state,
                        pincode: customerInput.pincode,
                        gender: customerInput.gender,
                    })
                    .returning({ id: customer.id })

                customerId = createdCustomer.id
            }

            const [createdOrder] = await tx
                .insert(order)
                .values({
                    status: "placed",
                    customer_id: customerId,
                    // These legacy columns keep older consumers working.
                    product_id: items[0].productId,
                    qty: items[0].qty,
                    subtotal,
                    discount,
                    shipping,
                    tax,
                    total,
                    shipping_name: customerInput.fullName,
                    shipping_email: customerInput.email,
                    shipping_mobile: customerInput.mobile,
                    shipping_address: customerInput.address,
                    shipping_city: customerInput.city,
                    shipping_state: customerInput.state,
                    shipping_pincode: customerInput.pincode,
                    shipping_gender: customerInput.gender,
                    idempotency_key: idempotencyKey,
                })
                .returning()

            await tx.insert(orderItem).values(
                items.map((item) => ({
                    order_id: createdOrder.id,
                    product_id: item.productId,
                    product_name: item.name,
                    product_image: item.image,
                    unit_price: item.price,
                    original_price: item.originalPrice,
                    qty: item.qty,
                    line_total: item.lineTotal,
                })),
            )

            for (const item of items) {
                const updated = await tx
                    .update(product)
                    .set({
                        stock: sql`${product.stock} - ${item.qty}`,
                    })
                    .where(
                        and(
                            eq(product.id, item.productId),
                            eq(product.status, ACTIVE_STATUS),
                            gte(product.stock, item.qty),
                        ),
                    )
                    .returning({ id: product.id })

                if (updated.length === 0) {
                    throw new PublicError(
                        409,
                        `${item.name} no longer has enough stock.`,
                    )
                }
            }

            await tx
                .delete(cartItem)
                .where(eq(cartItem.cart_id, cartRow.id))
            await tx
                .update(cart)
                .set({ updated_at: new Date() })
                .where(eq(cart.id, cartRow.id))

            return {
                order: await buildOrderConfirmation(tx, createdOrder.id),
                duplicate: false,
            }
        })

        return res
            .status(transactionResult.duplicate ? 200 : 201)
            .json({
                message: transactionResult.duplicate
                    ? "Order already placed"
                    : "Order placed successfully",
                result: transactionResult,
            })
    } catch (error) {
        if (error?.code === "23505" && idempotencyKey) {
            const existing = await getExistingOrderConfirmation(
                idempotencyKey,
            ).catch(() => null)

            if (existing) {
                return res.status(200).json({
                    message: "Order already placed",
                    result: { order: existing, duplicate: true },
                })
            }
        }

        if (error?.code === "23505") {
            return res.status(409).json({
                message:
                    "These customer details are already in use. Please check your details and try again.",
            })
        }

        return respondError(res, error, "unable to place order")
    }
}

module.exports = {
    getHome,
    getProducts,
    getProductBySlug,
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    createOrder,
}
