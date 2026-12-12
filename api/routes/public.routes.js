const { Router } = require("express")
const {
    getHome,
    getProducts,
    getProductBySlug,
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    createOrder,
} = require("../controllers/public.controller")
const {
    publicRateLimit,
    orderRateLimit,
} = require("../middlewares/public-rate-limit")
const router = Router()

router.use(publicRateLimit)

router
    .get("/home", getHome)
    .get("/products", getProducts)
    .get("/products/:slug", getProductBySlug)
    .get("/cart", getCart)
    .post("/cart", addToCart)
    .patch("/cart/:itemId", updateCartItem)
    .delete("/cart/:itemId", removeCartItem)
    .post("/orders", orderRateLimit, createOrder)

module.exports = router
