const { Router } = require("express")
const { addProduct, getProduct, updateProduct, deleteProduct } = require("../controllers/admin.controller")
const upload = require("../utils/upload")
const router = Router()

router
    .post("/product", upload, addProduct)
    .get("/product", getProduct)
    .put("/product/:id", updateProduct)
    .delete("/product/:id", deleteProduct)
module.exports = router