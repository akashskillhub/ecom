const { Router } = require("express")
const customerAuth = require("../middlewares/customer-auth")
const {
    publicRateLimit,
    customerProfileRateLimit,
    customerEmailChangeRateLimit,
    customerOtpVerifyRateLimit,
} = require("../middlewares/public-rate-limit")
const {
    getProfile,
    updateProfile,
    resendEmailChangeOtp,
    verifyEmailChange,
    getDashboard,
    getOrders,
    getOrder,
} = require("../controllers/customer.controller")
const router = Router()

router.use(publicRateLimit, customerAuth)

router
    .get("/profile", getProfile)
    .patch("/profile", customerProfileRateLimit, updateProfile)
    .post(
        "/profile/email/resend",
        customerEmailChangeRateLimit,
        resendEmailChangeOtp,
    )
    .post(
        "/profile/email/verify",
        customerOtpVerifyRateLimit,
        verifyEmailChange,
    )
    .get("/dashboard", getDashboard)
    .get("/orders", getOrders)
    .get("/orders/:id", getOrder)

module.exports = router
