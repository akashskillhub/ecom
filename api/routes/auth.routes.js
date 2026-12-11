const { Router } = require("express")
const { adminLogin, adminLogout, adminChangePassword } = require("../controllers/auth.controller")
const router = Router()

router
    .post("/admin/signin", adminLogin)
    .post("/admin/signout", adminLogout)
    .post("/admin/change-password", adminChangePassword)

module.exports = router