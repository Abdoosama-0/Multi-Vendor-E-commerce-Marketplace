/*
 * One-off, idempotent migration: single-store FastStore  ->  multi-vendor marketplace.
 *
 *   node scripts/migrateToMultiStore.js            (uses MONGODB_URI from .env)
 *   node scripts/migrateToMultiStore.js --dry-run  (reports what would change)
 *
 * What it does (safe to run repeatedly):
 *  1. users.isAdmin  -> users.role (SUPER_ADMIN / CUSTOMER)
 *  2. creates ONE default store ("Muscular") owned by the first admin, status APPROVED
 *  3. categories: attach to the default store, replace the global unique(name) index
 *  4. products: attach to the default store, category name -> Category _id, add slug
 *  5. orders: attach to the default store and snapshot title/price/image per line
 * Nothing is deleted; legacy fields are only read.
 */
require('dotenv').config()
const mongoose = require('mongoose')
const { ROLES, STORE_STATUS } = require('../config/constants')
const { slugify } = require('../utils/helpers')

const DRY = process.argv.includes('--dry-run')
const DEFAULT_STORE = {
  name: process.env.DEFAULT_STORE_NAME || 'Muscular',
  slug: process.env.DEFAULT_STORE_SLUG || 'muscular',
  description: 'Gym supplements and fitness gear - the original FastStore shop.',
  specialization: 'Supplements',
  logo: '/logo.png',
  coverImage: '/logo1.png',
}

const log = (...a) => console.log(DRY ? '[dry-run]' : '[migrate]', ...a)

async function run() {
  await mongoose.connect(process.env.MONGODB_URI)
  const db = mongoose.connection.db
  const users = db.collection('users')
  const stores = db.collection('stores')
  const categories = db.collection('categories')
  const products = db.collection('products')
  const orders = db.collection('orders')

  // 1. roles --------------------------------------------------------------
  const admins = await users.countDocuments({ isAdmin: true, role: { $exists: false } })
  const customers = await users.countDocuments({ isAdmin: { $ne: true }, role: { $exists: false } })
  log(`users: ${admins} admin(s) -> SUPER_ADMIN, ${customers} -> CUSTOMER`)
  if (!DRY) {
    await users.updateMany({ isAdmin: true, role: { $exists: false } }, { $set: { role: ROLES.SUPER_ADMIN } })
    await users.updateMany({ role: { $exists: false } }, { $set: { role: ROLES.CUSTOMER } })
  }

  // 2. default store ------------------------------------------------------
  let store = await stores.findOne({ slug: DEFAULT_STORE.slug })
  const needsLegacy =
    (await categories.countDocuments({ store: { $exists: false } })) +
      (await products.countDocuments({ store: { $exists: false } })) +
      (await orders.countDocuments({ store: { $exists: false } })) >
    0
  if (!store && needsLegacy) {
    const owner = await users.findOne({ role: ROLES.SUPER_ADMIN }, { sort: { _id: 1 } })
    if (!owner) throw new Error('No admin user found to own the legacy store. Create/promote one first.')
    log(`creating default store "${DEFAULT_STORE.name}" owned by ${owner.email}`)
    if (!DRY) {
      const now = new Date()
      const res = await stores.insertOne({
        ...DEFAULT_STORE,
        owner: owner._id,
        status: STORE_STATUS.APPROVED,
        rejectionReason: '',
        suspensionReason: '',
        isFeatured: true,
        contact: { email: owner.email, phone: owner.phone || '' },
        submittedAt: now,
        reviewedAt: now,
        adminNotification: { sent: false, error: '' },
        createdAt: now,
        updatedAt: now,
      })
      store = { _id: res.insertedId }
    }
  }
  if (!store) {
    log(DRY ? 'nothing else to do without a store (dry run)' : 'nothing to migrate')
    return mongoose.disconnect()
  }
  const storeId = store._id

  // 3. categories ---------------------------------------------------------
  log(`categories without store: ${await categories.countDocuments({ store: { $exists: false } })}`)
  if (!DRY) {
    await categories.updateMany({ store: { $exists: false } }, { $set: { store: storeId } })
    try {
      await categories.dropIndex('name_1') // old global unique(name)
    } catch (e) {
      /* already dropped */
    }
  }

  // 4. products -----------------------------------------------------------
  const legacyProducts = await products.find({ store: { $exists: false } }).toArray()
  log(`products to migrate: ${legacyProducts.length}`)
  const usedSlugs = new Set((await products.find({ store: storeId }, { projection: { slug: 1 } }).toArray()).map((p) => p.slug))
  const catByName = new Map()
  for (const c of await categories.find({ store: storeId }).toArray()) catByName.set(c.name, c._id)

  for (const p of legacyProducts) {
    let categoryId = p.category
    if (typeof p.category === 'string') {
      if (/^[a-f\d]{24}$/i.test(p.category)) categoryId = new mongoose.Types.ObjectId(p.category)
      else {
        categoryId = catByName.get(p.category)
        if (!categoryId) {
          // Product pointing at a category that no longer exists: recreate it so nothing is orphaned.
          log(`  creating missing category "${p.category}"`)
          if (!DRY) {
            const owner = await users.findOne({ role: ROLES.SUPER_ADMIN })
            const r = await categories.insertOne({
              store: storeId, name: p.category, createdBy: owner._id, description: '', categoryPhoto: '',
              createdAt: new Date(), updatedAt: new Date(),
            })
            categoryId = r.insertedId
            catByName.set(p.category, categoryId)
          }
        }
      }
    }
    const base = slugify(p.title) || 'product'
    let slug = base
    let n = 1
    while (usedSlugs.has(slug)) slug = `${base}-${++n}`
    usedSlugs.add(slug)
    if (!DRY) await products.updateOne({ _id: p._id }, { $set: { store: storeId, slug, category: categoryId } })
  }

  // 5. orders -------------------------------------------------------------
  const legacyOrders = await orders.find({ store: { $exists: false } }).toArray()
  log(`orders to migrate: ${legacyOrders.length}`)
  for (const o of legacyOrders) {
    const lines = []
    for (const line of o.products || []) {
      const prod = await products.findOne({ _id: line.productId })
      lines.push({
        productId: line.productId,
        store: storeId,
        title: prod ? prod.title : 'Unknown product',
        image: prod && prod.imageUrls ? prod.imageUrls[0] : '',
        // Historical price is unknown; totalPrice on the order stays the source of truth.
        price: prod ? prod.price : 0,
        quantity: line.quantity,
      })
    }
    if (!DRY) await orders.updateOne({ _id: o._id }, { $set: { store: storeId, products: lines, checkoutId: String(o._id) } })
  }

  // indexes declared in the models (unique slug, per-store category names, ...)
  if (!DRY) {
    for (const m of ['store', 'category', 'product', 'order', 'user']) require(`../models/${m}`)
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()))
    log('indexes synced')
  }
  log('done')
  await mongoose.disconnect()
}

run().catch(async (e) => {
  console.error('migration failed:', e)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
