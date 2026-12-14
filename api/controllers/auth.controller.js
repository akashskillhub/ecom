const { eq } = require("drizzle-orm")
const db = require("../config/db")
const { admin } = require("../models")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const config = require("../config")

const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body
        // select * from admin where email=email
        const [result] = await db.select().from(admin).where(eq(admin.email, email))

        if (!result) {
            return res.status(401).json({
                message: "invalid credentials",
            })
        }

        const verify = await bcrypt.compare(password, result.password)

        if (!verify) {
            return res.status(401).json({
                message: "invalid credentials",
            })
        }

        // create token
        const token = jwt.sign(
            { id: result.id, email: result.email },
            config.JWT_SECRET,
            { expiresIn: "1h" },
        )
        // send cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: config.NODE_ENV === "production",
            maxAge: 3600000, // 1 hour
        })
        return res.status(200).json({
            message: "login success",
            result: {
                id: result.id,
                name: result.name,
                email: result.email,
            },
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to login",
        })
    }
}

const adminLogout = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: config.NODE_ENV === "production",
            path: "/",
        })

        return res.status(200).json({
            message: "logout success",
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to logout",
        })
    }
}

const adminChangePassword = async (req, res) => {
    try {
        return res.status(200).json({
            message: "password change success",
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to change password",
        })
    }
}

module.exports = { adminLogin, adminLogout, adminChangePassword }
