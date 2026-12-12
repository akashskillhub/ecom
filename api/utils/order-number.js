const getOrderNumber = (id) => `ORD-${String(id).padStart(6, "0")}`

module.exports = { getOrderNumber }
