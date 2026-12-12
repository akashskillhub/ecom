// Product seeder: inserts 50 demo products, each with a related image.
//
// Reuses the existing database connection from config/db.js (pg Pool + drizzle)
// exactly like seeder/index.js does. No new connection is created.
//
// Run from anywhere: node seeder/product-seeder.js
//
// - Loads api/.env explicitly, so DATABASE_URL is available regardless of cwd.
// - Seeds 50 products across the existing categories, one related image each.
// - Idempotent: rows are matched by their unique "seed-..." slug and updated on
//   re-runs, so duplicates are never created and existing products are untouched.

const path = require("path")

// Must run before config/db reads DATABASE_URL via config.
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true })

const { eq, like, sql } = require("drizzle-orm")
const db = require("../config/db")
const { product } = require("../models")

const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`

// Exactly 50 products. Images are category-matched and were verified to resolve.
const catalog = [
    // cloth
    { name: "Essential Cotton Crew Neck T-Shirt", category: "cloth", brand: "UrbanWear", material: "cotton", size: "M", color: "White", gender: "Unisex", stock: 120, price: 499, original_price: 799, featured: true, image: image("photo-1521572163474-6864f9cf17ab") },
    { name: "Classic Slim Fit Denim Jeans", category: "cloth", brand: "UrbanWear", material: "denim", size: "32", color: "Blue", gender: "Male", stock: 80, price: 1299, original_price: 1999, image: image("photo-1542272604-787c3835535d") },
    { name: "Floral Summer Midi Dress", category: "cloth", brand: "Bloom & Co", material: "viscose", size: "M", color: "Pink", gender: "Female", stock: 60, price: 1499, original_price: 2499, image: image("photo-1595777457583-95e059d581b8") },
    { name: "Vintage Faux Leather Biker Jacket", category: "cloth", brand: "UrbanWear", material: "leather", size: "L", color: "Black", gender: "Unisex", stock: 45, price: 2999, original_price: 4499, image: image("photo-1551028719-00167b16eac5") },
    { name: "Oxford Button-Down Formal Shirt", category: "cloth", brand: "UrbanWear", material: "cotton", size: "L", color: "White", gender: "Male", stock: 90, price: 999, original_price: 1599, image: image("photo-1620799140408-edc6dcb6d633") },
    { name: "Relaxed Fit Graphic Print Tee", category: "cloth", brand: "UrbanWear", material: "cotton", size: "XL", color: "Yellow", gender: "Unisex", stock: 140, price: 599, original_price: 899, image: image("photo-1576566588028-4147f3842f27") },
    { name: "Premium Heavyweight Cotton Tee", category: "cloth", brand: "UrbanWear", material: "cotton", size: "M", color: "Black", gender: "Male", stock: 110, price: 699, original_price: 1099, image: image("photo-1618354691373-d851c5c3a990") },
    { name: "Linen Blend Casual Shirt", category: "cloth", brand: "UrbanWear", material: "linen", size: "L", color: "Blue", gender: "Male", stock: 70, price: 1099, original_price: 1799, image: image("photo-1583743814966-8936f5b7be1a") },
    { name: "Checked Flannel Overshirt", category: "cloth", brand: "UrbanWear", material: "flannel", size: "XL", color: "Red", gender: "Unisex", stock: 55, price: 1199, original_price: 1899, image: image("photo-1598033129183-c4f50c736f10") },

    // electronics
    { name: "Wireless Over-Ear Bluetooth Headphones", category: "electronics", brand: "TechNova", material: "plastic", size: "One Size", color: "Black", gender: "Unisex", stock: 75, price: 2499, original_price: 3999, featured: true, image: image("photo-1505740420928-5e560c06d30e") },
    { name: "Ultrabook 14-inch Laptop", category: "electronics", brand: "TechNova", material: "aluminium", size: "One Size", color: "Silver", gender: "Unisex", stock: 30, price: 54999, original_price: 64999, image: image("photo-1496181133206-80ce9b88a853") },
    { name: "Mirrorless Digital Camera Kit", category: "electronics", brand: "TechNova", material: "plastic", size: "One Size", color: "Black", gender: "Unisex", stock: 20, price: 42999, original_price: 49999, image: image("photo-1516035069371-29a1b244cc32") },
    { name: "Smart Fitness Watch with AMOLED Display", category: "electronics", brand: "TechNova", material: "silicone", size: "One Size", color: "Black", gender: "Unisex", stock: 85, price: 3499, original_price: 4999, image: image("photo-1523275335684-37898b6baf30") },
    { name: "5G Smartphone 128GB", category: "electronics", brand: "TechNova", material: "glass", size: "One Size", color: "Blue", gender: "Unisex", stock: 40, price: 18999, original_price: 22999, image: image("photo-1511707171634-5f897ff02aa9") },
    { name: "Noise-Cancelling Earbuds", category: "electronics", brand: "TechNova", material: "plastic", size: "One Size", color: "White", gender: "Unisex", stock: 100, price: 1999, original_price: 2999, image: image("photo-1583394838336-acd977736f90") },
    { name: "Gaming Laptop 15-inch", category: "electronics", brand: "TechNova", material: "aluminium", size: "One Size", color: "Black", gender: "Unisex", stock: 18, price: 72999, original_price: 84999, image: image("photo-1588872657578-7efd1f1555ed") },
    { name: "Smartwatch with Heart Rate Monitor", category: "electronics", brand: "TechNova", material: "silicone", size: "One Size", color: "Pink", gender: "Female", stock: 65, price: 2999, original_price: 4499, image: image("photo-1546868871-7041f2a55e12") },
    { name: "Thin & Light Business Laptop", category: "electronics", brand: "TechNova", material: "aluminium", size: "One Size", color: "Grey", gender: "Unisex", stock: 25, price: 48999, original_price: 57999, image: image("photo-1593642632823-8f785ba67e45") },

    // home
    { name: "Modern Fabric Accent Chair", category: "home", brand: "CasaNova", material: "fabric", size: "One Size", color: "Grey", gender: "Unisex", stock: 22, price: 8999, original_price: 12999, featured: true, image: image("photo-1513694203232-719a280e022f") },
    { name: "Scandinavian Dining Chair", category: "home", brand: "CasaNova", material: "wood", size: "One Size", color: "Brown", gender: "Unisex", stock: 35, price: 4999, original_price: 6999, image: image("photo-1567538096630-e0c55bd6374c") },
    { name: "Three-Seater Velvet Sofa", category: "home", brand: "CasaNova", material: "velvet", size: "One Size", color: "Blue", gender: "Unisex", stock: 12, price: 24999, original_price: 34999, image: image("photo-1555041469-a586c61ea9bc") },
    { name: "Minimalist Table Lamp", category: "home", brand: "CasaNova", material: "metal", size: "One Size", color: "White", gender: "Unisex", stock: 48, price: 1799, original_price: 2599, image: image("photo-1507473885765-e6ed057f782c") },
    { name: "Wooden Coffee Table", category: "home", brand: "CasaNova", material: "wood", size: "One Size", color: "Brown", gender: "Unisex", stock: 26, price: 7499, original_price: 10999, image: image("photo-1586023492125-27b2c045efd7") },
    { name: "Rustic Bookshelf Organizer", category: "home", brand: "CasaNova", material: "wood", size: "One Size", color: "Brown", gender: "Unisex", stock: 18, price: 5999, original_price: 8499, image: image("photo-1493663284031-b7e3aefcae8e") },
    { name: "Indoor Plant Ceramic Planter", category: "home", brand: "CasaNova", material: "ceramic", size: "One Size", color: "White", gender: "Unisex", stock: 60, price: 899, original_price: 1299, image: image("photo-1556228453-efd6c1ff04f6") },
    { name: "Arc Floor Lamp", category: "home", brand: "CasaNova", material: "metal", size: "One Size", color: "Black", gender: "Unisex", stock: 30, price: 3499, original_price: 4999, image: image("photo-1540932239986-30128078f3c5") },

    // shoes
    { name: "Lightweight Running Shoes", category: "shoes", brand: "StrideOne", material: "mesh", size: "UK 8", color: "Red", gender: "Unisex", stock: 90, price: 2999, original_price: 4499, featured: true, image: image("photo-1542291026-7eec264c27ff") },
    { name: "Classic Leather Derby Shoes", category: "shoes", brand: "StrideOne", material: "leather", size: "UK 9", color: "Brown", gender: "Male", stock: 40, price: 3999, original_price: 5999, image: image("photo-1549298916-b41d501d3772") },
    { name: "Everyday Canvas Sneakers", category: "shoes", brand: "StrideOne", material: "canvas", size: "UK 7", color: "White", gender: "Unisex", stock: 120, price: 1499, original_price: 2299, image: image("photo-1600185365483-26d7a4cc7519") },
    { name: "High-Top Basketball Shoes", category: "shoes", brand: "StrideOne", material: "synthetic", size: "UK 10", color: "Blue", gender: "Male", stock: 55, price: 4999, original_price: 6999, image: image("photo-1595950653106-6c9ebd614d3a") },
    { name: "Trail Hiking Boots", category: "shoes", brand: "StrideOne", material: "leather", size: "UK 9", color: "Brown", gender: "Unisex", stock: 35, price: 5499, original_price: 7999, image: image("photo-1608231387042-66d1773070a5") },
    { name: "Retro Court Sneakers", category: "shoes", brand: "StrideOne", material: "suede", size: "UK 8", color: "Green", gender: "Unisex", stock: 70, price: 3499, original_price: 4999, image: image("photo-1491553895911-0055eca6402d") },
    { name: "Slip-On Loafers", category: "shoes", brand: "StrideOne", material: "leather", size: "UK 7", color: "Black", gender: "Male", stock: 45, price: 2799, original_price: 3999, image: image("photo-1560769629-975ec94e6a86") },
    { name: "Casual Suede Sneakers", category: "shoes", brand: "StrideOne", material: "suede", size: "UK 8", color: "Beige", gender: "Unisex", stock: 65, price: 3199, original_price: 4599, image: image("photo-1460353581641-37baddab0fa2") },

    // accessories
    { name: "Stainless Steel Analog Watch", category: "accessories", brand: "CarryLux", material: "stainless steel", size: "One Size", color: "Silver", gender: "Unisex", stock: 50, price: 4999, original_price: 7499, featured: true, image: image("photo-1524592094714-0f0654e20314") },
    { name: "Water-Resistant Laptop Backpack", category: "accessories", brand: "CarryLux", material: "polyester", size: "One Size", color: "Black", gender: "Unisex", stock: 85, price: 1999, original_price: 2999, image: image("photo-1553062407-98eeb64c6a62") },
    { name: "Polarized Aviator Sunglasses", category: "accessories", brand: "CarryLux", material: "metal", size: "One Size", color: "Gold", gender: "Unisex", stock: 75, price: 1299, original_price: 1999, image: image("photo-1572635196237-14b3f281503f") },
    { name: "Leather Tote Handbag", category: "accessories", brand: "CarryLux", material: "leather", size: "One Size", color: "Tan", gender: "Female", stock: 42, price: 3499, original_price: 4999, image: image("photo-1584917865442-de89df76afd3") },
    { name: "Compact Crossbody Sling Bag", category: "accessories", brand: "CarryLux", material: "nylon", size: "One Size", color: "Black", gender: "Unisex", stock: 95, price: 1499, original_price: 2299, image: image("photo-1548036328-c9fa89d128fa") },
    { name: "Chronograph Sports Watch", category: "accessories", brand: "CarryLux", material: "stainless steel", size: "One Size", color: "Black", gender: "Male", stock: 38, price: 5999, original_price: 8499, image: image("photo-1622560480605-d83c853bc5c3") },
    { name: "Canvas Weekender Duffel Bag", category: "accessories", brand: "CarryLux", material: "canvas", size: "One Size", color: "Olive", gender: "Unisex", stock: 33, price: 2799, original_price: 3999, image: image("photo-1590874103328-eac38a683ce7") },
    { name: "Leather Strap Minimalist Watch", category: "accessories", brand: "CarryLux", material: "leather", size: "One Size", color: "Brown", gender: "Unisex", stock: 48, price: 2999, original_price: 4499, image: image("photo-1509941943102-10c232535736") },

    // books
    { name: "The Art of Clean Code (Paperback)", category: "books", brand: "ReadWell", material: "paper", size: "One Size", color: "White", gender: "Unisex", stock: 100, price: 499, original_price: 699, featured: true, image: image("photo-1544947950-fa07a98d237f") },
    { name: "Atomic Habits - Hardcover Edition", category: "books", brand: "ReadWell", material: "hardcover", size: "One Size", color: "White", gender: "Unisex", stock: 120, price: 699, original_price: 999, image: image("photo-1512820790803-83ca734da794") },
    { name: "Mystery Thriller Novel Collection", category: "books", brand: "ReadWell", material: "paperback", size: "One Size", color: "Multi", gender: "Unisex", stock: 60, price: 899, original_price: 1299, image: image("photo-1495446815901-a7297e633e8d") },
    { name: "The Psychology of Money", category: "books", brand: "ReadWell", material: "paperback", size: "One Size", color: "Yellow", gender: "Unisex", stock: 110, price: 399, original_price: 599, image: image("photo-1524995997946-a1c2e315a42f") },
    { name: "Design Thinking Handbook", category: "books", brand: "ReadWell", material: "hardcover", size: "One Size", color: "Blue", gender: "Unisex", stock: 55, price: 799, original_price: 1199, image: image("photo-1589998059171-988d887df646") },
    { name: "Sapiens: A Brief History of Humankind", category: "books", brand: "ReadWell", material: "paperback", size: "One Size", color: "White", gender: "Unisex", stock: 80, price: 599, original_price: 899, image: image("photo-1543002588-bfa74002ed7e") },
    { name: "Modern Fiction Bestseller Bundle", category: "books", brand: "ReadWell", material: "paperback", size: "One Size", color: "Multi", gender: "Unisex", stock: 40, price: 1299, original_price: 1899, image: image("photo-1532012197267-da84d127e765") },
    { name: "Cookbook: Everyday Indian Recipes", category: "books", brand: "ReadWell", material: "hardcover", size: "One Size", color: "Orange", gender: "Unisex", stock: 65, price: 899, original_price: 1299, image: image("photo-1618666012174-83b441c0bc76") },
]

const slugify = (value) =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")

const buildRows = () =>
    catalog.map((item) => ({
        name: item.name,
        images: item.image,
        price: item.price,
        original_price: item.original_price,
        size: item.size,
        color: item.color,
        gender: item.gender,
        stock: item.stock,
        category: item.category,
        material: item.material,
        brand: item.brand,
        description: `${item.name} in ${item.color}. ${item.material} build, ${item.gender.toLowerCase()} fit.`,
        slug: `seed-${slugify(item.name)}`,
        status: "active",
        featured: Boolean(item.featured),
    }))

const closePool = async () => {
    try {
        if (db.$client && typeof db.$client.end === "function") {
            await db.$client.end()
        }
    } catch {
        // Ignore close errors so the seed result is still reported.
    }
}

const run = async () => {
    const rows = buildRows()

    // Match only rows owned by this seeder by slug, so existing products are
    // never modified or deleted and re-runs stay idempotent.
    const existing = await db
        .select({ id: product.id, slug: product.slug })
        .from(product)
        .where(like(product.slug, "seed-%"))

    const existingBySlug = new Map(existing.map((row) => [row.slug, row.id]))
    const toInsert = []
    const toUpdate = []

    for (const row of rows) {
        const id = existingBySlug.get(row.slug)
        if (id) {
            toUpdate.push({ id, row })
        } else {
            toInsert.push(row)
        }
    }

    if (toInsert.length > 0) {
        await db.insert(product).values(toInsert)
    }

    for (const { id, row } of toUpdate) {
        await db.update(product).set(row).where(eq(product.id, id))
    }

    const [seedCount] = await db
        .select({ count: sql`count(*)::int` })
        .from(product)
        .where(like(product.slug, "seed-%"))
    const [totalCount] = await db.select({ count: sql`count(*)::int` }).from(product)

    console.log(`Generated products: ${rows.length}`)
    console.log(`Inserted: ${toInsert.length}, updated: ${toUpdate.length}`)
    console.log(`Seeded products in database: ${seedCount.count}`)
    console.log(`Total products in database: ${totalCount.count}`)
}

run()
    .then(closePool)
    .catch(async (error) => {
        console.error("Seeding failed:", error)
        await closePool()
        process.exitCode = 1
    })
