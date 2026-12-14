const config = require("../config")
const { SESSION_DAYS, REFRESH_DAYS } = require("./customer-otp")

const CUSTOMER_ACCESS_COOKIE = "customer_session"
const CUSTOMER_REFRESH_COOKIE = "customer_refresh"
const REFRESH_COOKIE_PATH = "/auth/customer"

const isProduction = () => config.NODE_ENV === "production"

const getSameSite = () => (isProduction() ? "none" : "lax")

const getAccessCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: getSameSite(),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
})

const getRefreshCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: getSameSite(),
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000,
})

const getClearAccessCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: getSameSite(),
    path: "/",
})

const getClearRefreshCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: getSameSite(),
    path: REFRESH_COOKIE_PATH,
})

const readBearerToken = (req) => {
    const header = req.get("authorization")

    if (typeof header !== "string") {
        return null
    }

    const match = header.match(/^Bearer\s+(.+)$/i)
    const token = match?.[1]?.trim()

    return token || null
}

const isMobileClient = (req) =>
    String(req.get("x-client-type") || "").toLowerCase() === "mobile"

const toCustomerDto = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    mobile: row.mobile,
    address: row.address,
    city: row.city ?? null,
    state: row.state ?? null,
    pincode: row.pincode ?? null,
    gender: row.gender,
    status: row.status ?? "active",
    createdAt: row.created_at ?? null,
})

module.exports = {
    CUSTOMER_ACCESS_COOKIE,
    CUSTOMER_REFRESH_COOKIE,
    REFRESH_COOKIE_PATH,
    getAccessCookieOptions,
    getRefreshCookieOptions,
    getClearAccessCookieOptions,
    getClearRefreshCookieOptions,
    readBearerToken,
    isMobileClient,
    toCustomerDto,
}
