const { Router } = require("express")
const {
    adminLogin,
    adminLogout,
    adminChangePassword,
} = require("../controllers/auth.controller")
const {
    sendOtp,
    resendOtp,
    verifyLoginOtp,
    getSession,
    refreshSession,
    logout,
} = require("../controllers/customer-auth.controller")
const customerAuth = require("../middlewares/customer-auth")
const {
    customerOtpRequestRateLimit,
    customerOtpIpRateLimit,
    customerOtpVerifyRateLimit,
} = require("../middlewares/public-rate-limit")
const router = Router()

router
    .post("/admin/signin", adminLogin)
    .post("/admin/signout", adminLogout)
    .post("/admin/change-password", adminChangePassword)
    .post(
        "/customer/send-otp",
        customerOtpIpRateLimit,
        customerOtpRequestRateLimit,
        sendOtp,
    )
    .post(
        "/customer/resend-otp",
        customerOtpIpRateLimit,
        customerOtpRequestRateLimit,
        resendOtp,
    )
    .post(
        "/customer/verify-otp",
        customerOtpVerifyRateLimit,
        verifyLoginOtp,
    )
    .get("/customer/session", customerAuth, getSession)
    .post("/customer/refresh", refreshSession)
    .post("/customer/logout", logout)

module.exports = router
