const admin = require("./admin")
const customer = require("./customer")
const order = require("./order")
const product = require("./product")
const cart = require("./cart")
const cartItem = require("./cart_item")
const orderItem = require("./order_item")

module.exports = { customer, admin, order, product, cart, cartItem, orderItem }
