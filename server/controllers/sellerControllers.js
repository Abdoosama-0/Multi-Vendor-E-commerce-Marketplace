/*
 * Seller (STORE_OWNER) controllers.
 *
 * SECURITY MODEL: `isStoreOwner` resolves `req.store` from the authenticated
 * user. No handler reads a store id from params/body/query; every query below
 * is filtered by `req.store._id`, so changing an :id in the URL can only ever
 * reach documents that belong to the caller's own store (otherwise: 404).
 */
const Product = require('../models/product')
const Category = require('../models/category')
const Order = require('../models/order')
const Store = require('../models/store')
const { ORDER_STATUSES, ORDER_TRANSITIONS, LOW_STOCK_THRESHOLD } = require('../config/constants')
const { escapeRegex, slugify, parsePaging, cleanupUploads, isDuplicateKey } = require('../utils/helpers')
const { validateStoreInput, checkStoreUniqueness } = require('../services/storeValidation')
const validator = require('validator')
const { newDeliveryToken, confirmUrl, loadOrderForEmail } = require('../services/delivery')
const { notifyOrderShipped, notifyOrderDelivered } = require('../services/notifications')

const MAX_IMAGES = 8
// Checks that the string is a valid ID
const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v))

// ================================ overview ================================

// Store dashboard statistics
const getOverview = async (req, res) => {
  const store = req.store._id
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
  const live = { store, isDeleted: false }

  const [sales, byStatus, totalProducts, lowStock, outOfStock, salesByDay, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: { store, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' }, items: { $sum: '$totalQuantity' } } },
    ]),
    Order.aggregate([{ $match: { store } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Product.countDocuments(live),
    Product.find({ ...live, quantity: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } })
      .sort({ quantity: 1 })
      .limit(10)
      .select('title slug quantity imageUrls'),
    Product.countDocuments({ ...live, quantity: 0 }),
    Order.aggregate([
      { $match: { store, createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find({ store }).sort({ createdAt: -1 }).limit(5).populate('userId', 'name'),
  ])

  const counts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]))
  res.json({
    store: { _id: req.store._id, name: req.store.name, slug: req.store.slug },
    totalSales: (sales[0] && sales[0].total) || 0,
    itemsSold: (sales[0] && sales[0].items) || 0,
    totalOrders: byStatus.reduce((n, s) => n + s.count, 0),
    pendingOrders: counts.pending || 0,
    ordersByStatus: counts,
    totalProducts,
    outOfStock,
    lowStockThreshold: LOW_STOCK_THRESHOLD,
    lowStock,
    salesByDay,
    recentOrders,
  })
}

// ================================ categories ================================

// Returns the store's categories
const getCategories = async (req, res) => {
  const categories = await Category.aggregate([
    { $match: { store: req.store._id } },
    {
      $lookup: {
        from: 'products',
        let: { cid: '$_id' },
        pipeline: [{ $match: { $expr: { $eq: ['$category', '$$cid'] }, isDeleted: false } }, { $count: 'n' }],
        as: 'p',
      },
    },
    { $addFields: { productCount: { $ifNull: [{ $arrayElemAt: ['$p.n', 0] }, 0] } } },
    { $project: { p: 0 } },
    { $sort: { name: 1 } },
  ])
  res.json({ message: 'All categories', categories })
}

// Adds a new category
const addCategory = async (req, res) => {
  const name = String(req.body.name || '').trim()
  const description = String(req.body.description || '').trim()
  if (!name || name.length > 60) {
    await cleanupUploads(req.file ? [req.file] : [])
    return res.status(400).json({ message: 'Category name is required (max 60 characters)' })
  }
  try {
    const category = await Category.create({
      store: req.store._id,
      name,
      description: description.slice(0, 500),
      categoryPhoto: req.file ? req.file.path : '',
      createdBy: req.userId,
    })
    res.status(201).json({ message: 'Category created successfully', category })
  } catch (err) {
    await cleanupUploads(req.file ? [req.file] : [])
    if (isDuplicateKey(err)) return res.status(409).json({ message: 'You already have a category with this name' })
    throw err
  }
}

// Updates a category
const updateCategory = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, store: req.store._id })
  if (!category) {
    await cleanupUploads(req.file ? [req.file] : [])
    return res.status(404).json({ message: 'Category not found' })
  }
  const name = String(req.body.name || '').trim()
  if (!name || name.length > 60) {
    await cleanupUploads(req.file ? [req.file] : [])
    return res.status(400).json({ message: 'Category name is required (max 60 characters)' })
  }
  category.name = name
  if (req.body.description !== undefined) category.description = String(req.body.description).trim().slice(0, 500)
  if (req.file) category.categoryPhoto = req.file.path
  else if (req.body.removePhoto === 'true') category.categoryPhoto = '' // the photo is optional, so the seller may remove it
  try {
    await category.save()
  } catch (err) {
    await cleanupUploads(req.file ? [req.file] : [])
    if (isDuplicateKey(err)) return res.status(409).json({ message: 'You already have a category with this name' })
    throw err
  }
  res.json({ message: 'Category updated successfully', category })
}

// Deletes a category (only if it has no products)
const deleteCategory = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, store: req.store._id })
  if (!category) return res.status(404).json({ message: 'Category not found' })
  if (await Product.exists({ store: req.store._id, category: category._id })) {
    return res.status(400).json({ message: 'Cannot delete category with existing products' })
  }
  await category.deleteOne()
  res.json({ message: 'Category deleted successfully' })
}

// ================================ products ================================

// Generates a product slug that is unique within the store
const uniqueProductSlug = async (storeId, title, excludeId) => {
  const base = slugify(title) || 'product'
  let slug = base
  let n = 1
  while (await Product.exists({ store: storeId, slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    n += 1
    slug = `${base}-${n}`
  }
  return slug
}

// Validates product data before adding or updating
const validateProductFields = async (req, body, { partial } = {}) => {
  const errors = {}
  const values = {}
  // Checks whether this field was sent
  const has = (k) => body[k] !== undefined

  if (!partial || has('title')) {
    const title = String(body.title || '').trim()
    if (!title || title.length > 150) errors.title = 'Title is required (max 150 characters)'
    else values.title = title
  }
  if (!partial || has('price')) {
    const price = Number(body.price)
    if (body.price === '' || body.price === undefined || !Number.isFinite(price) || price < 0) errors.price = 'Price must be a positive number'
    else values.price = price
  }
  if (!partial || has('quantity')) {
    const quantity = Number(body.quantity)
    if (body.quantity === '' || body.quantity === undefined || !Number.isInteger(quantity) || quantity < 0)
      errors.quantity = 'Quantity must be a whole number, 0 or more'
    else values.quantity = quantity
  }
  if (has('details')) values.details = String(body.details).slice(0, 5000)
  if (!partial || has('category')) {
    // The category must belong to THIS store: it blocks attaching products to another seller's category.
    if (!isObjectId(body.category) || !(await Category.exists({ _id: body.category, store: req.store._id })))
      errors.category = 'Please choose one of your own categories'
    else values.category = body.category
  }
  return { errors, values }
}

// Lists the store's products (active or deleted) with search and filtering
const listProducts = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 20, 100)
  const query = { store: req.store._id, isDeleted: req.path.endsWith('/deleted') }
  if (req.query.category && isObjectId(req.query.category)) query.category = req.query.category
  const search = String(req.query.search || '').trim().slice(0, 80)
  if (search) query.title = new RegExp(escapeRegex(search), 'i')
  if (req.query.stock === 'low') query.quantity = { $gt: 0, $lte: LOW_STOCK_THRESHOLD }
  if (req.query.stock === 'out') query.quantity = 0

  const sort = req.query.sort === 'stock' ? { quantity: 1 } : { createdAt: -1 }
  const [products, total, deletedProductsCount] = await Promise.all([
    Product.find(query).sort(sort).skip(skip).limit(limit).populate('category', 'name'),
    Product.countDocuments(query),
    Product.countDocuments({ store: req.store._id, isDeleted: true }),
  ])
  res.json({ products, currentPage: page, totalPages: Math.ceil(total / limit), totalProducts: total, deletedProductsCount })
}

// Returns one of the store's products
const getProduct = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, store: req.store._id }).populate('category', 'name')
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json(product)
}

// Adds a new product
const addProduct = async (req, res) => {
  const images = (req.files || []).map((f) => f.path)
  const { errors, values } = await validateProductFields(req, req.body)
  if (images.length < 1) errors.images = 'At least one image is required'
  if (images.length > MAX_IMAGES) errors.images = `At most ${MAX_IMAGES} images`
  if (Object.keys(errors).length) {
    await cleanupUploads(req.files)
    return res.status(400).json({ message: 'Please complete the data', errors })
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const slug = await uniqueProductSlug(req.store._id, values.title)
      const product = await Product.create({ ...values, slug: attempt ? `${slug}-${Date.now() % 10000}` : slug, store: req.store._id, imageUrls: images })
      return res.status(201).json({ message: 'Product added successfully', product })
    } catch (err) {
      if (!isDuplicateKey(err) || attempt === 2) {
        await cleanupUploads(req.files)
        throw err
      }
    }
  }
}

// Updates a product and its images
const editProduct = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, store: req.store._id })
  if (!product) {
    await cleanupUploads(req.files)
    return res.status(404).json({ message: "Product doesn't exist" })
  }
  const { errors, values } = await validateProductFields(req, req.body, { partial: true })

  let imageUrls = product.imageUrls
  const newImages = (req.files || []).map((f) => f.path)
  if (req.body.existingImages !== undefined || newImages.length) {
    let kept = []
    if (req.body.existingImages !== undefined) {
      try {
        kept = JSON.parse(req.body.existingImages)
        if (!Array.isArray(kept)) throw new Error()
      } catch (e) {
        errors.images = 'existingImages is not valid JSON'
      }
      // Only images this product already has can be kept; arbitrary URLs are ignored.
      kept = (Array.isArray(kept) ? kept : []).filter((u) => product.imageUrls.includes(u))
    } else {
      kept = product.imageUrls
    }
    imageUrls = [...kept, ...newImages]
    if (imageUrls.length < 1) errors.images = 'At least one image is required'
    if (imageUrls.length > MAX_IMAGES) errors.images = `At most ${MAX_IMAGES} images`
  }

  if (Object.keys(errors).length) {
    await cleanupUploads(req.files)
    return res.status(400).json({ message: 'Please fix the highlighted fields', errors })
  }
  Object.assign(product, values, { imageUrls })
  await product.save()
  res.json({ product })
}

// Updates the stock quantity
const updateStock = async (req, res) => {
  const quantity = Number(req.body.quantity)
  if (!Number.isInteger(quantity) || quantity < 0) return res.status(400).json({ message: 'Quantity must be a whole number, 0 or more' })
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, store: req.store._id, isDeleted: false },
    { $set: { quantity } },
    { new: true }
  )
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json({ message: 'Stock updated', product })
}

// Deletes a product (soft delete, can be restored)
const deleteProduct = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, store: req.store._id, isDeleted: false },
    { $set: { isDeleted: true, quantity: 0 } }
  )
  if (!product) return res.status(404).json({ message: 'Product not available' })
  res.json({ message: 'The product has been successfully deleted.' })
}

// Restores a deleted product
const restoreProduct = async (req, res) => {
  const quantity = Number(req.body.quantity)
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'you must choose quantity ' })
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, store: req.store._id, isDeleted: true },
    { $set: { isDeleted: false, quantity } }
  )
  if (!product) return res.status(404).json({ message: 'Product not available' })
  res.json({ message: 'The product has been successfully restored.' })
}

// ================================= orders =================================

// Lists the store's orders
const getOrders = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 20, 100)
  const query = { store: req.store._id }
  const status = req.params.status || req.query.status
  if (status && status !== 'all') {
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: `status must be one of: ${ORDER_STATUSES.join(', ')}` })
    query.status = status
  }
  const [orders, total] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('userId', 'name email'),
    Order.countDocuments(query),
  ])
  res.json({ message: 'all orders', orders, currentPage: page, totalPages: Math.ceil(total / limit), totalOrders: total })
}

// Returns the details of a single order
const getOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, store: req.store._id })
    .populate('userId', 'name email phone')
    .populate('products.productId', 'title price imageUrls slug _id')
  if (!order) return res.status(404).json({ message: 'Order not found' })
  res.json({ message: 'order found', order })
}

// Changes the order status; stock is returned if cancelled.
// Shipping needs the shipping company's email: it receives the delivery details
// and a secret link to confirm the delivery, and the customer is told the order is on its way.
const updateOrderStatus = async (req, res) => {
  const { status } = req.body || {}
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status value', validValues: ORDER_STATUSES })
  }
  const current = await Order.findOne({ _id: req.params.id, store: req.store._id })
  if (!current) return res.status(404).json({ message: 'Order not found' })
  if (!ORDER_TRANSITIONS[current.status].includes(status)) {
    return res.status(409).json({ message: `An order that is ${current.status} cannot become ${status}` })
  }

  const set = { status }
  let token = null
  if (status === 'shipped') {
    const courierEmail = typeof req.body.courierEmail === 'string' ? req.body.courierEmail.trim().toLowerCase() : ''
    if (!courierEmail || !validator.isEmail(courierEmail)) {
      return res.status(400).json({ message: "Enter the shipping company's email", errors: { courierEmail: 'A valid email is required' } })
    }
    token = newDeliveryToken()
    Object.assign(set, { courierEmail, deliveryTokenHash: token.hash, deliveryTokenExpires: token.expires, shippedAt: new Date() })
  }
  if (status === 'delivered') Object.assign(set, { deliveredAt: new Date(), deliveredBy: 'store' })
  if (status === 'cancelled') set.cancelledBy = 'store'

  // Compare-and-set on the previous status so two concurrent updates can't both win (and double-restock).
  const order = await Order.findOneAndUpdate(
    { _id: current._id, store: req.store._id, status: current.status },
    { $set: set },
    { new: true }
  )
  if (!order) return res.status(409).json({ message: 'The order was changed by someone else, please reload' })
  if (status === 'cancelled') {
    await Promise.all(
      order.products.map((p) => Product.updateOne({ _id: p.productId, store: req.store._id }, { $inc: { quantity: p.quantity } }))
    )
  }

  let courierEmailSent
  if (status === 'shipped') {
    const full = await loadOrderForEmail(order._id)
    const result = await notifyOrderShipped(full, confirmUrl(token.raw), token.expires)
    courierEmailSent = !!(result && result.success)
  }
  if (status === 'delivered') {
    loadOrderForEmail(order._id).then((full) => notifyOrderDelivered(full)).catch((e) => console.error('delivery email:', e.message))
  }

  res.json({
    message: courierEmailSent === false
      ? 'The order is marked as shipped, but the email to the shipping company could not be sent. Please send them the details yourself and mark the order as delivered when they deliver it.'
      : 'Order status updated successfully',
    order,
    ...(courierEmailSent !== undefined ? { courierEmailSent } : {}),
  })
}

// ================================ settings ================================

// Returns the store settings
const getStoreSettings = async (req, res) => {
  const store = await Store.findById(req.store._id).select('-adminNotification -reviewedBy')
  res.json({ store })
}

// Updates the store settings
const updateStoreSettings = async (req, res) => {
  const files = req.files || {}
  // Rejects the request and deletes the uploaded images
  const fail = async (status, payload) => {
    await cleanupUploads(files)
    return res.status(status).json(payload)
  }
  // Owners can't change their slug (it would break shared links) nor status, owner or featured flag.
  const { errors, values } = validateStoreInput(req.body, { partial: true, allowSlug: false })
  await checkStoreUniqueness(values, req.store._id, errors)
  if (Object.keys(errors).length) return fail(400, { message: 'Please fix the highlighted fields', errors })

  const store = await Store.findById(req.store._id)
  const { contact, ...rest } = values
  Object.assign(store, rest)
  if (contact) store.contact = { ...(store.contact ? store.contact.toObject() : {}), ...contact }
  if (files.logo && files.logo[0]) store.logo = files.logo[0].path
  if (files.coverImage && files.coverImage[0]) store.coverImage = files.coverImage[0].path
  try {
    await store.save()
  } catch (err) {
    if (isDuplicateKey(err)) return fail(409, { message: 'A store with this name already exists' })
    throw err
  }
  res.json({ message: 'Store updated', store })
}

module.exports = {
  getOverview,
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  listProducts,
  getProduct,
  addProduct,
  editProduct,
  updateStock,
  deleteProduct,
  restoreProduct,
  getOrders,
  getOrder,
  updateOrderStatus,
  getStoreSettings,
  updateStoreSettings,
}
