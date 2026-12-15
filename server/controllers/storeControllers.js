// Public store logic: home page, browsing stores and products, and applying to open a store
const Store = require('../models/store')
const Product = require('../models/product')
const Category = require('../models/category')
const PlatformSettings = require('../models/platformSettings')
const { STORE_STATUS, SPECIALIZATIONS } = require('../config/constants')
const { escapeRegex, parsePaging, cleanupUploads, isDuplicateKey } = require('../utils/helpers')
const { validateStoreInput, checkStoreUniqueness } = require('../services/storeValidation')
const { notifyAdminNewApplication } = require('../services/notifications')

// Fields that are safe to show to anybody. Owner, review data and internal flags never leave the server here.
const PUBLIC_STORE_FIELDS = 'name slug logo coverImage description specialization isFeatured contact createdAt'

// Finds an approved store by slug
const findPublicStore = (slug) =>
  Store.findOne({ slug: String(slug || '').toLowerCase(), status: STORE_STATUS.APPROVED }).select(PUBLIC_STORE_FIELDS)

// ============================== public marketplace ==============================

// Returns the specializations and the number of stores in each
const getSpecializations = async (req, res) => {
  const counts = await Store.aggregate([
    { $match: { status: STORE_STATUS.APPROVED } },
    { $group: { _id: '$specialization', count: { $sum: 1 } } },
  ])
  const byName = Object.fromEntries(counts.map((c) => [c._id, c.count]))
  res.json({ specializations: SPECIALIZATIONS.map((name) => ({ name, count: byName[name] || 0 })) })
}

// Returns featured and newest stores for the home page
const getMarketplaceHome = async (req, res) => {
  const approved = { status: STORE_STATUS.APPROVED }
  const [featured, recent, total] = await Promise.all([
    Store.find({ ...approved, isFeatured: true }).select(PUBLIC_STORE_FIELDS).sort({ createdAt: -1 }).limit(8),
    Store.find(approved).select(PUBLIC_STORE_FIELDS).sort({ createdAt: -1 }).limit(8),
    Store.countDocuments(approved),
  ])
  res.json({ featured, recent, totalStores: total })
}

// Returns the store list with search, filtering and sorting
const listStores = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 12, 48)
  const query = { status: STORE_STATUS.APPROVED }
  if (req.query.specialization && SPECIALIZATIONS.includes(req.query.specialization)) {
    query.specialization = req.query.specialization
  }
  const search = String(req.query.search || '').trim().slice(0, 60)
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    query.$or = [{ name: re }, { description: re }, { specialization: re }]
  }
  const sort = req.query.sort === 'name' ? { name: 1 } : { createdAt: -1 }

  const [stores, total] = await Promise.all([
    Store.find(query).select(PUBLIC_STORE_FIELDS).sort(sort).skip(skip).limit(limit).collation({ locale: 'en' }),
    Store.countDocuments(query),
  ])
  res.json({ stores, currentPage: page, totalPages: Math.ceil(total / limit), totalStores: total })
}

// Returns a single store page and its categories
const getStore = async (req, res) => {
  const store = await findPublicStore(req.params.slug)
  if (!store) return res.status(404).json({ message: 'Store not found' })

  const categories = await Category.aggregate([
    { $match: { store: store._id } },
    {
      $lookup: {
        from: 'products',
        let: { cid: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$category', '$$cid'] }, isDeleted: false, quantity: { $gt: 0 } } },
          { $count: 'n' },
        ],
        as: 'p',
      },
    },
    { $project: { name: 1, description: 1, categoryPhoto: 1, productCount: { $ifNull: [{ $arrayElemAt: ['$p.n', 0] }, 0] } } },
    { $sort: { name: 1 } },
  ])
  res.json({ store, categories })
}

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { title: 1 },
}

// Returns a store's products with search and category/price filtering
const getStoreProducts = async (req, res) => {
  const store = await findPublicStore(req.params.slug)
  if (!store) return res.status(404).json({ message: 'Store not found' })

  const { page, limit, skip } = parsePaging(req.query, 12, 48)
  // Every query is pinned to this store: products of other stores can never leak in.
  const query = { store: store._id, isDeleted: false, quantity: { $gt: 0 } }

  if (req.query.category) {
    if (!/^[a-f\d]{24}$/i.test(req.query.category)) return res.status(400).json({ message: 'Invalid category' })
    query.category = req.query.category
  }
  const search = String(req.query.search || '').trim().slice(0, 80)
  if (search) query.title = new RegExp(escapeRegex(search), 'i')

  const min = Number(req.query.minPrice)
  const max = Number(req.query.maxPrice)
  if (req.query.minPrice !== undefined && req.query.minPrice !== '' && Number.isFinite(min)) query.price = { ...query.price, $gte: min }
  if (req.query.maxPrice !== undefined && req.query.maxPrice !== '' && Number.isFinite(max)) query.price = { ...query.price, $lte: max }

  const sort = SORTS[req.query.sort] || SORTS.newest
  const [products, total] = await Promise.all([
    Product.find(query)
      .select('-isDeleted -__v')
      .populate('category', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .collation({ locale: 'en' }),
    Product.countDocuments(query),
  ])
  res.json({ products, currentPage: page, totalPages: Math.ceil(total / limit), totalProducts: total })
}

// Returns the details of a single product
const getStoreProduct = async (req, res) => {
  const store = await findPublicStore(req.params.slug)
  if (!store) return res.status(404).json({ message: 'Store not found' })
  const product = await Product.findOne({ store: store._id, slug: req.params.productSlug, isDeleted: false })
    .select('-isDeleted -__v')
    .populate('category', 'name')
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json({ product, store })
}

// Used by the cart to know current stock. Only exposes stock of purchasable products.
// Returns the available quantity of a product
const getProductQuantity = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.productId, isDeleted: false }).select('quantity store')
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.status(200).json({ message: 'Product quantity retrieved successfully', quantity: product.quantity })
}

// ============================== store application ==============================

// The applicant's own store (any status) – drives the "application status" screen.
// Returns the current user's store, whatever its status
const getMyStore = async (req, res) => {
  const store = await Store.findOne({ owner: req.userId }).select('-adminNotification -reviewedBy')
  res.json({ store })
}

// Handles a new store application (or re-application after rejection)
const applyForStore = async (req, res) => {
  const files = req.files || {}
  // Rejects the request and deletes the uploaded images
  const reject = async (status, payload) => {
    await cleanupUploads(files)
    return res.status(status).json(payload)
  }

  const settings = await PlatformSettings.get()
  if (!settings.allowStoreApplications) {
    return reject(403, { message: 'New store applications are currently closed' })
  }

  const existing = await Store.findOne({ owner: req.userId })
  if (existing && existing.status !== STORE_STATUS.REJECTED) {
    return reject(409, {
      message:
        existing.status === STORE_STATUS.PENDING
          ? 'You already have an application waiting for review'
          : 'You already own a store',
    })
  }

  const { errors, values } = validateStoreInput(req.body)
  const logo = files.logo && files.logo[0]
  const cover = files.coverImage && files.coverImage[0]
  if (!logo && !existing) errors.logo = 'A store logo is required'
  if (!cover && !existing) errors.coverImage = 'A cover image is required'
  await checkStoreUniqueness(values, existing && existing._id, errors)
  if (Object.keys(errors).length) return reject(400, { message: 'Please fix the highlighted fields', errors })

  let store
  try {
    if (existing) {
      // Re-application after a rejection reuses the same document (one store per owner).
      Object.assign(existing, values, {
        status: STORE_STATUS.PENDING,
        rejectionReason: '',
        submittedAt: new Date(),
        reviewedAt: undefined,
        reviewedBy: undefined,
        adminNotification: { sent: false, error: '' },
      })
      if (logo) existing.logo = logo.path
      if (cover) existing.coverImage = cover.path
      store = await existing.save()
    } else {
      store = await Store.create({
        ...values,
        logo: logo.path,
        coverImage: cover.path,
        owner: req.userId,
        status: STORE_STATUS.PENDING,
      })
    }
  } catch (err) {
    if (isDuplicateKey(err)) return reject(409, { message: 'Store name or slug is already taken' })
    await cleanupUploads(files)
    throw err
  }

  // The application is already saved; a failing mail server must not undo it.
  const mail = await notifyAdminNewApplication(store, req.user)
  store.adminNotification = {
    sent: !!mail.success,
    error: mail.success ? '' : String((mail.error && mail.error.message) || 'unknown').slice(0, 200),
  }
  await store.save()

  res.status(201).json({
    message: 'Your application was submitted and is waiting for approval',
    store: { _id: store._id, name: store.name, slug: store.slug, status: store.status },
  })
}

module.exports = {
  getSpecializations,
  getMarketplaceHome,
  listStores,
  getStore,
  getStoreProducts,
  getStoreProduct,
  getProductQuantity,
  getMyStore,
  applyForStore,
}
