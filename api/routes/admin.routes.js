const { Router } = require("express")
const {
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
} = require("../controllers/admin.controller")
const adminAuth = require("../middlewares/admin-auth")
const upload = require("../utils/upload")
const router = Router()

router.use(adminAuth)

router
    .post("/product", upload, addProduct)
    .get("/product", getProduct)
    .put("/product/:id", upload, updateProduct)
    .delete("/product/:id", deleteProduct)
    .get("/users", getUsers)
    .get("/users/:id", getUser)
    .patch("/users/:id/status", updateUserStatus)
    .get("/orders", getOrders)
    .get("/orders/:id", getOrder)
    .patch("/orders/:id/status", updateOrderStatus)

module.exports = router
