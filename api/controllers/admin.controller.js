const db = require("../config/db");
const { product } = require("../models");
const cloud = require("./../utils/cloud")
const addProduct = async (req, res) => {
    try {
        const {
            name,
            price,
            size,
            color,
            gender,
            stock,
            category,
            material,
            brand,
        } = req.body


        if (!req.file) {
            return res.status(400).json({ message: "image required" })
        }
        // UPLOAD TO CLOUDINARY
        const { secure_url } = await cloud.uploader.upload(req.file.path)

        // insert into product values(....)
        await db.insert(product).values({ ...req.body, images: secure_url })

        return res.status(200).json({
            message: "addProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to addProduct"
        });
    }
};
const getProduct = async (req, res) => {
    try {
        // select * from product;
        const result = await db.select().from(product)
        return res.status(200).json({
            message: "getProduct success",
            result
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to getProduct"
        });
    }
};
const updateProduct = async (req, res) => {
    try {

        // UPLOAD TO CLOUDINARY
        if (req.file) {
            const { secure_url } = await cloud.uploader.upload(req.file.path)
            req.body.images = secure_url
        }

        // insert into product values(....)
        await db.insert(product).values({ ...req.body, images: secure_url })

        return res.status(200).json({
            message: "updateProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to updateProduct"
        });
    }
};
const deleteProduct = async (req, res) => {
    try {

        const { id } = req.params
        await db.delete(product).where(product.id, id)
        return res.status(200).json({
            message: "deleteProduct success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to deleteProduct"
        });
    }
};

module.exports = { addProduct, getProduct, updateProduct, deleteProduct };