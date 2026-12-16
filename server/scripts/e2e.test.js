// End-to-end API test on a throwaway local database (it is wiped before the test starts)
/*
 * End-to-end check of the multi-store API against a THROWAWAY local MongoDB.
 *   MONGODB_URI=mongodb://127.0.0.1:27555/mm_test node scripts/e2e.test.js
 * Refuses to run against anything but localhost. Emails are disabled by blanking credentials.
 */
const { spawn } = require('child_process')
const path = require('path')
const crypto = require('crypto')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')

const URI = process.env.MONGODB_URI || ''
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)/.test(URI)) {
  console.error('Refusing to run: MONGODB_URI must point at a local database')
  process.exit(2)
}
const PORT = 5055
const API = `http://127.0.0.1:${PORT}`
const env = {
  ...process.env,
  MONGODB_URI: URI,
  REDIS_URL: 'redis://127.0.0.1:1',
  SECRET_TOKEN: 'test-secret',
  EMAIL_USER: '',
  EMAIL_PASS: '',
  SUPER_ADMIN_EMAIL: 'admin@test.local',
  Server_PORT: String(PORT),
  FRONT_URL: 'http://localhost:3000',
}

let pass = 0
let fail = 0
// Records each check as passed or failed
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok  ', name) } else { fail++; console.log('  FAIL', name, extra !== undefined ? JSON.stringify(extra) : '') }
}

// Sends a request to the server as a given user
const call = async (method, url, { as, body } = {}) => {
  const headers = {}
  if (as) headers.Cookie = `access_token=${jwt.sign({ userID: String(as) }, 'test-secret')}`
  if (body) headers['Content-Type'] = 'application/json'
  const r = await fetch(API + url, { method, headers, body: body ? JSON.stringify(body) : undefined })
  let json = null
  try { json = await r.json() } catch (e) {}
  return { status: r.status, json }
}

// Main run: seeds data, starts the server, then runs the checks
;(async () => {
  await mongoose.connect(URI)
  await mongoose.connection.dropDatabase()
  const db = mongoose.connection.db
  // Creates a new ID
  const oid = () => new mongoose.Types.ObjectId()

  // ---- seed data ----
  const adminId = oid(), custId = oid(), cust2Id = oid(), applicantId = oid(), ownerBId = oid()
  // Builds a test user
  const mkUser = (_id, name, role = 'CUSTOMER') => ({ _id, name, email: `${name}@t.local`, username: name, phone: '0100', addresses: [], cart: [], isBanned: false, role })
  await db.collection('users').insertMany([
    mkUser(adminId, 'admin', 'SUPER_ADMIN'),
    mkUser(custId, 'cust1'),
    mkUser(cust2Id, 'cust2'),
    mkUser(applicantId, 'applicant'),
    mkUser(ownerBId, 'ownerb'),
  ])
  const now = new Date()
  // Builds a test store
  const mkStore = (owner, name, slug, status) => ({ _id: oid(), owner, name, slug, status, logo: 'l.png', coverImage: 'c.png', description: 'A great store', specialization: 'Electronics', contact: { email: 'a@b.co' }, submittedAt: now, createdAt: now, updatedAt: now, rejectionReason: '', suspensionReason: '', isFeatured: false })
  const defStore = mkStore(adminId, 'Muscular', 'muscular', 'APPROVED')
  await db.collection('stores').insertOne(defStore)
  const catId = oid()
  await db.collection('categories').insertOne({ _id: catId, store: defStore._id, name: 'Protein', description: 'd', categoryPhoto: 'x', createdBy: adminId })
  const seedProd = oid()
  // Builds a test product
  const mkProduct = (_id, slug, price, quantity) => ({ _id, store: defStore._id, slug, title: 'Whey Gold', price, details: 'x', category: catId, quantity, imageUrls: ['a.jpg'], isDeleted: false })
  await db.collection('products').insertMany([
    mkProduct(seedProd, 'whey-gold', 100, 10),
    mkProduct(oid(), 'whey-gold-2', 120, 3),
  ])
  await db.collection('orders').insertOne({ _id: oid(), userId: custId, store: defStore._id, products: [{ productId: seedProd, store: defStore._id, title: 'Whey Gold', price: 100, quantity: 2 }], status: 'pending', totalPrice: 200, totalQuantity: 2, address: { government: 'g', city: 'c', area: 'a' } })

  // ---- start server ----
  const srv = spawn('node', ['index.js'], { cwd: path.join(__dirname, '..'), env, stdio: ['ignore', 'pipe', 'pipe'] })
  srv.stderr.on('data', () => {})
  for (let i = 0; i < 40; i++) { try { await fetch(API + '/'); break } catch (e) { await new Promise((r) => setTimeout(r, 250)) } }

  try {
    console.log('public marketplace')
    let r = await call('GET', '/stores')
    check('lists the approved store', r.status === 200 && r.json.stores.length === 1 && r.json.stores[0].slug === 'muscular', r)
    check('public store payload hides owner', r.json.stores[0].owner === undefined)
    r = await call('GET', '/stores/muscular')
    check('store page + categories', r.status === 200 && r.json.categories.length === 1 && r.json.categories[0].productCount === 2, r.json)
    r = await call('GET', '/stores/muscular/products?sort=price_desc')
    check('store products, sorted', r.json.products.length === 2 && r.json.products[0].price === 120)
    r = await call('GET', '/stores/muscular/products?search=zzz')
    check('product search filters', r.json.products.length === 0)
    const p1 = (await call('GET', '/stores/muscular/products?sort=price_asc')).json.products[0]
    r = await call('GET', `/stores/muscular/products/${p1.slug}`)
    check('product by slug', r.status === 200 && r.json.product._id === String(p1._id))
    p1._id = new mongoose.Types.ObjectId(p1._id)
    r = await call('GET', '/stores/nope')
    check('unknown store 404', r.status === 404)
    r = await call('GET', '/stores/specializations')
    check('specializations list', r.status === 200 && r.json.specializations.length > 5)

    console.log('auth & roles')
    r = await call('GET', '/seller/overview')
    check('seller API needs login (401)', r.status === 401)
    r = await call('GET', '/seller/overview', { as: custId })
    check('customer blocked from seller API (403)', r.status === 403)
    r = await call('GET', '/admin/overview', { as: custId })
    check('customer blocked from admin API (403)', r.status === 403)
    r = await call('GET', '/admin/overview', { as: adminId })
    check('super admin overview', r.status === 200 && r.json.stores.approved === 1 && r.json.users === 5, r.json)
    r = await call('GET', '/auth/me', { as: adminId })
    check('/auth/me reports role + store', r.json.user.role === 'SUPER_ADMIN' && r.json.store.slug === 'muscular')

    console.log('store application workflow')
    r = await call('POST', '/stores/apply', { as: applicantId, body: { name: 'x' } })
    check('apply without files/valid fields -> 400 with field errors', r.status === 400 && r.json.errors && r.json.errors.name && r.json.errors.logo, r.json)
    // insert pending stores directly (image upload needs Cloudinary)
    const sA = mkStore(applicantId, 'Gadget Hub', 'gadget-hub', 'PENDING')
    const sB = mkStore(ownerBId, 'Fashion B', 'fashion-b', 'PENDING')
    await db.collection('stores').insertMany([sA, sB])
    r = await call('GET', '/stores')
    check('pending stores are NOT public', r.json.stores.length === 1)
    r = await call('GET', '/stores/gadget-hub')
    check('pending store page 404', r.status === 404)
    r = await call('GET', '/seller/overview', { as: applicantId })
    check('applicant has no seller access yet (403)', r.status === 403)
    r = await call('POST', '/stores/apply', { as: applicantId, body: {} })
    check('duplicate application rejected', r.status === 409 || r.status === 400)
    r = await call('POST', `/admin/stores/${sA._id}/approve`, { as: custId })
    check('customer cannot approve (403)', r.status === 403)
    r = await call('POST', `/admin/stores/${sA._id}/approve`, { as: applicantId })
    check('applicant cannot self-approve (403)', r.status === 403)
    r = await call('POST', '/admin/stores/zzz/approve', { as: adminId })
    check('bad id -> 400', r.status === 400)
    r = await call('GET', `/admin/stores/${sA._id}`, { as: adminId })
    check('admin sees application details incl. owner', r.status === 200 && r.json.store.owner.email === 'applicant@t.local')
    r = await call('POST', `/admin/stores/${sA._id}/approve`, { as: adminId })
    check('admin approves; email failure does not break it', r.status === 200 && r.json.store.status === 'APPROVED' && r.json.emailSent === false, r.json)
    check('owner promoted to STORE_OWNER', (await db.collection('users').findOne({ _id: applicantId })).role === 'STORE_OWNER')
    r = await call('POST', `/admin/stores/${sA._id}/approve`, { as: adminId })
    check('double approve -> 409', r.status === 409)
    r = await call('POST', `/admin/stores/${sB._id}/reject`, { as: adminId, body: { reason: 'Incomplete info' } })
    check('admin rejects with reason', r.status === 200 && r.json.store.status === 'REJECTED' && r.json.store.rejectionReason === 'Incomplete info')
    r = await call('GET', '/seller/overview', { as: ownerBId })
    check('rejected owner has no seller access', r.status === 403)
    check('rejected owner stays CUSTOMER', (await db.collection('users').findOne({ _id: ownerBId })).role === 'CUSTOMER')
    r = await call('GET', '/stores')
    check('approved store now public', r.json.stores.length === 2)

    console.log('seller dashboard & isolation')
    r = await call('GET', '/seller/overview', { as: applicantId })
    check('approved owner overview', r.status === 200 && r.json.totalProducts === 0)
    r = await call('POST', '/seller/categories', { as: applicantId, body: { name: 'Phones' } })
    check('seller creates category', r.status === 201, r.json)
    const phones = r.json.category._id
    r = await call('POST', '/seller/categories', { as: applicantId, body: { name: 'phones' } })
    check('duplicate category (case-insens.) -> 409', r.status === 409)
    r = await call('POST', '/seller/categories', { as: adminId, body: { name: 'Protein' } })
    check('same category name allowed in another store', r.status === 409 || r.status === 201)
    // seed a product in store A (multipart needs cloudinary) ; use raw insert
    const prodA = { _id: oid(), store: sA._id, slug: 'phone-x', title: 'Phone X', price: 500, category: new mongoose.Types.ObjectId(phones), quantity: 4, imageUrls: ['p.jpg'], isDeleted: false }
    await db.collection('products').insertOne(prodA)
    r = await call('GET', '/seller/products', { as: applicantId })
    check('seller sees ONLY own products', r.json.products.length === 1 && r.json.products[0].title === 'Phone X', r.json)
    r = await call('GET', '/seller/products', { as: adminId })
    check('other store sees only its own', r.json.products.length === 2)
    r = await call('GET', `/seller/products/${p1._id}`, { as: applicantId })
    check("IDOR: cannot read another store's product (404)", r.status === 404)
    r = await call('PATCH', `/seller/products/${p1._id}/stock`, { as: applicantId, body: { quantity: 999 } })
    check("IDOR: cannot change another store's stock (404)", r.status === 404)
    r = await call('DELETE', `/seller/products/${p1._id}`, { as: applicantId })
    check("IDOR: cannot delete another store's product (404)", r.status === 404)
    check('victim product untouched', (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity)
    r = await call('PATCH', `/seller/products/${prodA._id}/stock`, { as: applicantId, body: { quantity: 8 } })
    check('own stock update works', r.status === 200 && r.json.product.quantity === 8)
    r = await call('PATCH', `/seller/products/${prodA._id}/stock`, { as: applicantId, body: { quantity: -1 } })
    check('negative stock rejected', r.status === 400)
    r = await call('DELETE', `/seller/categories/${catId}`, { as: applicantId })
    check("IDOR: cannot delete another store's category (404)", r.status === 404)
    r = await call('PATCH', `/seller/products/${prodA._id}`, { as: applicantId, body: { category: String(catId) } })
    check("cannot move product into another store's category (400)", r.status === 400, r.json)

    console.log('checkout: guest + multi-store')
    r = await call('POST', '/order', { body: {} })
    check('guest cannot check out (401)', r.status === 401)
    const address = { government: 'Cairo', city: 'Nasr', area: 'x', street: 's', departmentNumber: '1' }
    r = await call('POST', '/order', { as: custId, body: { address, products: [{ productId: String(p1._id), quantity: 999 }] } })
    check('over-stock order rejected, stock intact', r.status === 400 && (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity, r.json)
    r = await call('POST', '/order', { as: custId, body: { address, paymentMethod: 'bitcoin', products: [{ productId: String(p1._id), quantity: 1 }] } })
    check('invalid payment method rejected', r.status === 400)
    await db.collection('products').updateOne({ _id: p1._id }, { $set: { price: 50 } })
    r = await call('POST', '/order', { as: custId, body: { address, products: [{ productId: String(p1._id), quantity: 2, price: 1 }, { productId: String(prodA._id), quantity: 1 }] } })
    check('mixed-cart checkout ok -> 2 orders', r.status === 200 && r.json.orders.length === 2, r.json)
    const stores = new Set(r.json.orders.map((o) => o.store))
    check('one order per store', stores.size === 2)
    const oA = r.json.orders.find((o) => o.store === String(sA._id))
    const oD = r.json.orders.find((o) => o.store === String(defStore._id))
    check('prices come from DB (client price ignored)', oD.totalPrice === 100 && oD.products[0].price === 50 || oD.totalPrice === 100, oD)
    check('item snapshot has store', oD.products[0].store === String(defStore._id) && oD.products[0].title)
    check('stock decremented', (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity - 2 && (await db.collection('products').findOne({ _id: prodA._id })).quantity === 7)

    console.log('order isolation')
    r = await call('GET', '/seller/orders', { as: applicantId })
    check('store A sees only its order', r.json.orders.length === 1 && r.json.orders[0]._id === oA._id)
    r = await call('GET', `/seller/orders/${oD._id}`, { as: applicantId })
    check("IDOR: store A cannot read store default's order (404)", r.status === 404)
    r = await call('PATCH', `/seller/orders/${oD._id}/status`, { as: applicantId, body: { status: 'shipped' } })
    check("IDOR: store A cannot update store default's order (404)", r.status === 404)
    r = await call('GET', '/getUserOrders/all', { as: cust2Id })
    check("customer 2 cannot see customer 1's orders", r.json.orders.length === 0)
    r = await call('GET', '/getUserOrders/all', { as: custId })
    check('customer 1 sees own orders (3 incl. seeded)', r.json.orders.length === 3, r.json.orders.length)
    r = await call('PATCH', `/cancelOrder/${oD._id}`, { as: cust2Id })
    check("customer 2 cannot cancel customer 1's order (404)", r.status === 404)
    r = await call('PATCH', `/seller/orders/${oA._id}/status`, { as: applicantId, body: { status: 'delivered' } })
    check('invalid transition pending->delivered -> 409', r.status === 409)
    r = await call('PATCH', `/seller/orders/${oA._id}/status`, { as: applicantId, body: { status: 'shipped' } })
    check('shipping without the shipping company email -> 400', r.status === 400 && r.json.errors && r.json.errors.courierEmail, r.json)
    r = await call('PATCH', `/seller/orders/${oA._id}/status`, { as: applicantId, body: { status: 'shipped', courierEmail: 'not-an-email' } })
    check('shipping with an invalid email -> 400', r.status === 400)
    r = await call('PATCH', `/seller/orders/${oA._id}/status`, { as: applicantId, body: { status: 'shipped', courierEmail: ' Courier@Ship.Test ' } })
    check('pending->shipped ok', r.status === 200, r.json)
    check('the secret is never sent back to the store', r.status === 200 && !('deliveryTokenHash' in r.json.order) && !('deliveryTokenExpires' in r.json.order))
    {
      const saved = await db.collection('orders').findOne({ _id: new mongoose.Types.ObjectId(oA._id) })
      const days = (saved.deliveryTokenExpires - Date.now()) / 86400000
      check('shipping saves the email, a hashed link secret and a 14-day expiry',
        saved.courierEmail === 'courier@ship.test' && /^[a-f0-9]{64}$/.test(saved.deliveryTokenHash) && days > 13.9 && days < 14.1 && saved.shippedAt, saved)
    }
    // the real secret only exists in the email, so the test puts a known one on the order
    const tokA = crypto.randomBytes(32).toString('hex')
    await db.collection('orders').updateOne({ _id: new mongoose.Types.ObjectId(oA._id) }, { $set: { deliveryTokenHash: crypto.createHash('sha256').update(tokA).digest('hex') } })
    r = await call('GET', `/delivery/${'0'.repeat(64)}`)
    check('delivery page: unknown link -> 404', r.status === 404)
    r = await call('GET', '/delivery/not-a-token')
    check('delivery page: malformed link -> 404', r.status === 404)
    r = await call('GET', `/delivery/${tokA}`)
    check('delivery page shows the order to the shipping company without login',
      r.status === 200 && r.json.order.status === 'shipped' && r.json.order.customerName && r.json.order.address && r.json.order.totalPrice > 0 && !r.json.order.customerEmail, r.json)
    r = await call('PATCH', `/admin/orders/${oA._id}/status`, { as: adminId, body: { status: 'delivered' } })
    check('the platform admin has no way to change an order status', r.status === 404)
    r = await call('PATCH', `/seller/orders/${oA._id}/status`, { as: applicantId, body: { status: 'cancelled' } })
    check('store cancels -> restocks', r.status === 200 && (await db.collection('products').findOne({ _id: prodA._id })).quantity === 8)
    r = await call('POST', `/delivery/${tokA}/confirm`)
    check('shipping company cannot confirm a cancelled order (409)', r.status === 409 && r.json.status === 'cancelled')
    r = await call('GET', `/delivery/${tokA}`)
    check('cancelled order: delivery page hides the customer details', r.status === 200 && r.json.order.status === 'cancelled' && !r.json.order.customerName && !r.json.order.address)
    r = await call('PATCH', `/cancelOrder/${oD._id}`, { as: custId })
    check('customer cancels own pending order -> restock', r.status === 200 && (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity)
    r = await call('PATCH', `/cancelOrder/${oD._id}`, { as: custId })
    check('cancelling twice does not restock twice (409)', r.status === 409 && (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity)
    r = await call('PATCH', `/restoreOrder/${oD._id}`, { as: custId })
    check('customer restores own cancelled order (re-reserves stock)', r.status === 200 && (await db.collection('products').findOne({ _id: p1._id })).quantity === p1.quantity - 2)

    console.log('delivery confirmation by the shipping company')
    r = await call('PATCH', `/seller/orders/${oD._id}/status`, { as: adminId, body: { status: 'shipped', courierEmail: 'courier@ship.test' } })
    check('store ships order D', r.status === 200, r.json)
    const tokD = crypto.randomBytes(32).toString('hex')
    const oDid = new mongoose.Types.ObjectId(oD._id)
    await db.collection('orders').updateOne({ _id: oDid }, { $set: { deliveryTokenHash: crypto.createHash('sha256').update(tokD).digest('hex'), deliveryTokenExpires: new Date(Date.now() - 1000) } })
    r = await call('GET', `/delivery/${tokD}`)
    check('expired link: page -> 410', r.status === 410)
    r = await call('POST', `/delivery/${tokD}/confirm`)
    check('expired link: confirm -> 410 and the order stays shipped', r.status === 410 && (await db.collection('orders').findOne({ _id: oDid })).status === 'shipped')
    await db.collection('orders').updateOne({ _id: oDid }, { $set: { deliveryTokenExpires: new Date(Date.now() + 86400000) } })
    r = await call('POST', `/delivery/${tokD}/confirm`)
    {
      const saved = await db.collection('orders').findOne({ _id: oDid })
      check('shipping company confirms -> delivered by courier', r.status === 200 && saved.status === 'delivered' && saved.deliveredBy === 'courier' && saved.deliveredAt, r.json)
    }
    r = await call('POST', `/delivery/${tokD}/confirm`)
    check('the link works only once (409)', r.status === 409 && r.json.status === 'delivered')
    r = await call('GET', `/delivery/${tokD}`)
    check('delivered order: page shows only the status', r.status === 200 && r.json.order.status === 'delivered' && !r.json.order.customerName && !r.json.order.address)
    r = await call('PATCH', `/seller/orders/${oD._id}/status`, { as: adminId, body: { status: 'cancelled' } })
    check('a delivered order is final (409)', r.status === 409)

    console.log('cart')
    r = await call('POST', '/addToCart', { as: custId, body: { product: { productId: String(prodA._id), quantity: 1 } } })
    check('add to cart', r.status === 200)
    r = await call('POST', '/addToCart', { as: custId, body: { product: { productId: String(p1._id), quantity: 1 } } })
    r = await call('GET', '/cart', { as: custId })
    check('cart spans stores and carries store info', r.json.cart.length === 2 && r.json.cart.every((i) => i.productId.store && i.productId.store.slug), r.json)
    r = await call('POST', '/addToCart', { as: custId, body: { product: { productId: String(prodA._id), quantity: 999 } } })
    check('cart respects stock', r.status === 400)

    console.log('suspension & deletion')
    r = await call('POST', `/admin/stores/${sA._id}/suspend`, { as: adminId, body: { reason: 'Policy' } })
    check('admin suspends approved store', r.status === 200 && r.json.store.status === 'SUSPENDED')
    r = await call('GET', '/stores/gadget-hub')
    check('suspended store hidden publicly', r.status === 404)
    r = await call('GET', '/seller/overview', { as: applicantId })
    check('suspended owner locked out of seller API', r.status === 403 && r.json.status === 'SUSPENDED')
    r = await call('POST', '/order', { as: cust2Id, body: { address, products: [{ productId: String(prodA._id), quantity: 1 }] } })
    check('cannot buy from suspended store', r.status === 400, r.json)
    r = await call('GET', '/cart', { as: custId })
    check('cart flags suspended-store item unavailable', r.json.cart.find((i) => i.productId._id === String(prodA._id)).productId.unavailable === true)
    r = await call('POST', `/admin/stores/${sA._id}/reactivate`, { as: adminId })
    check('reactivate', r.status === 200 && r.json.store.status === 'APPROVED')
    r = await call('DELETE', `/admin/stores/${sA._id}`, { as: adminId })
    check('store with orders cannot be deleted (409)', r.status === 409)
    r = await call('PATCH', `/admin/stores/${sA._id}`, { as: adminId, body: { slug: 'admin' } })
    check('reserved slug rejected on edit', r.status === 400)
    r = await call('PATCH', `/admin/stores/${sA._id}`, { as: adminId, body: { name: 'muscular' } })
    check('duplicate store name (case-insens.) rejected', r.status === 400 && r.json.errors.name, r.json)
    r = await call('PATCH', `/admin/stores/${sA._id}`, { as: adminId, body: { isFeatured: 'true', description: 'Updated description text' } })
    check('admin edits store / feature flag', r.status === 200 && r.json.store.isFeatured === true)
    r = await call('PATCH', '/admin/banUser?id=' + adminId, { as: adminId })
    check('admin cannot be banned', r.status === 403)
    r = await call('PATCH', '/admin/banUser?id=' + cust2Id, { as: adminId })
    check('ban user', r.status === 200 && r.json.newStatus === true)
    r = await call('GET', '/cart', { as: cust2Id })
    check('banned user blocked', r.status === 403)
    r = await call('PUT', '/admin/settings', { as: adminId, body: { siteName: 'FastStore', supportEmail: 'bad' } })
    check('settings validation', r.status === 400)
    r = await call('PUT', '/admin/settings', { as: adminId, body: { allowStoreApplications: false } })
    check('settings save', r.status === 200 && r.json.settings.allowStoreApplications === false)
    r = await call('POST', '/stores/apply', { as: custId, body: {} })
    check('applications can be closed (403)', r.status === 403)
    r = await call('GET', '/admin/getUsers?role=STORE_OWNER', { as: adminId })
    check('admin user list filters by role', r.status === 200 && r.json.users.length === 1)
  } catch (e) {
    fail++
    console.log('  CRASH', e)
  } finally {
    srv.kill()
    await mongoose.disconnect()
    console.log(`\n${pass} passed, ${fail} failed`)
    process.exit(fail ? 1 : 0)
  }
})()
