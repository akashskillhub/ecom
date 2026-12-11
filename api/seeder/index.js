const config = require("../config");
const db = require("../config/db");
const { admin } = require("../models");
const bcrypt = require('bcryptjs')
const adminSeed = async (req, res) => {
    try {
        // chedck if admin exist
        // select * from admin limit(1)
        const [result] = await db.select().from(admin).limit(1)
        if (result) {
            console.log("admin already exist")
        } else {
            const hash = await bcrypt.hash(config.ADMIN_PASSWORD, 10)
            await db.insert(admin).values({
                name: config.ADMIN_NAME,
                email: config.ADMIN_EMAIL,
                password: hash,
            })
            console.log("admin seed complete")
        }

    } catch (error) {
        console.error(error)

    }
};


adminSeed()