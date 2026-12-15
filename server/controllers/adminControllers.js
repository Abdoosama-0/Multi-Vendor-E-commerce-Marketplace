/*
 * SUPER_ADMIN controllers. The router mounts `isAdmin` in front of everything
 * in here, so every handler can assume a verified platform administrator.
 */
const validator = require('validator')
const Store = require('../models/store')
const User = require('../models/user')
const Order = require('../models/order')
const Product = require('../models/product')
const Category = require('../models/category')
const PlatformSettings = require('../models/platformSettings')
const { STORE_STATUS, ROLES, ORDER_STATUSES } = require('../config/constants')
const { escapeRegex, parsePaging, cleanupUploads, isDuplicateKey } = require('../utils/helpers')
const { validateStoreInput, checkStoreUniqueness } = require('../services/storeValidation')
const notify = require('../services/notifications')

// Welcome message used to confirm admin access
const adminWelcome = (req, res) => res.json({ message: 'welcome admin' })

// ================================= overview =================================

// Platform-wide statistics for the admin dashboard
const getOverview = async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const [users, storeCounts, orderAgg, ordersByDay, topStores, pendingApplications] = await Promise.all([
    User.countDocuments(),
    Store.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalPrice', 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: '$store', revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'stores', localField: '_id', foreignField: '_id', as: 'store' } },
      { $unwind: '$store' },
      { $project: { revenue: 1, orders: 1, name: '$store.name', slug: '$store.slug' } },
    ]),
    Store.find({ status: STORE_STATUS.PENDING })
      .sort({ submittedAt: 1 })
      .limit(5)
      .select('name slug logo specialization submittedAt')
      .populate('owner', 'name email'),
  ])

  const byStatus = Object.fromEntries(storeCounts.map((s) => [s._id, s.count]))
  const stores = {
    total: storeCounts.reduce((n, s) => n + s.count, 0),
    pending: byStatus.PENDING || 0,
    approved: byStatus.APPROVED || 0,
    rejected: byStatus.REJECTED || 0,
    suspended: byStatus.SUSPENDED || 0,
  }
  res.json({
    users,
    stores,
    orders: (orderAgg[0] && orderAgg[0].totalOrders) || 0,
    revenue: (orderAgg[0] && orderAgg[0].revenue) || 0,
    ordersByDay,
    topStores,
    pendingApplications,
  })
}

// ================================== stores ==================================

// Lists stores and store applications
const listStores = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 20, 100)
  const query = {}
  if (req.query.status && Object.values(STORE_STATUS).includes(req.query.status)) query.status = req.query.status
  const search = String(req.query.search || '').trim().slice(0, 60)
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    query.$or = [{ name: re }, { slug: re }]
  }
  const [stores, total] = await Promise.all([
    Store.find(query)
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('name slug logo specialization status isFeatured submittedAt createdAt')
      .populate('owner', 'name email'),
    Store.countDocuments(query),
  ])
  res.json({ stores, currentPage: page, totalPages: Math.ceil(total / limit), totalStores: total })
}

// Returns a single store and its owner
const getStoreDetails = async (req, res) => {
  const store = await Store.findById(req.params.id)
    .populate('owner', 'name email phone isBanned createdAt')
    .populate('reviewedBy', 'name email')
  if (!store) return res.status(404).json({ message: 'Store not found' })
  const [products, orders] = await Promise.all([
    Product.countDocuments({ store: store._id, isDeleted: false }),
    Order.countDocuments({ store: store._id }),
  ])
  res.json({ store, stats: { products, orders } })
}

// Atomic status change: the filter on the current status makes double clicks
// and concurrent reviewers safe (the second one gets a 409).
// Safely moves a store from one status to another
const transition = async (req, res, { from, to, extra = {} }) => {
  const store = await Store.findOneAndUpdate(
    { _id: req.params.id, status: { $in: from } },
    { $set: { status: to, reviewedAt: new Date(), reviewedBy: req.userId, ...extra } },
    { new: true }
  )
  if (!store) {
    const current = await Store.findById(req.params.id).select('status')
    if (!current) {
      res.status(404).json({ message: 'Store not found' })
      return null
    }
    res.status(409).json({
      message: `A ${current.status.toLowerCase()} store cannot be moved to ${to.toLowerCase()}`,
      status: current.status,
    })
    return null
  }
  return store
}

// Cleans the rejection or suspension reason
const cleanReason = (v) => (typeof v === 'string' ? v.trim().slice(0, 500) : '')

// Approves a store and promotes its owner to STORE_OWNER
const approveStore = async (req, res) => {
  const store = await transition(req, res, {
    from: [STORE_STATUS.PENDING, STORE_STATUS.REJECTED],
    to: STORE_STATUS.APPROVED,
    extra: { rejectionReason: '', suspensionReason: '' },
  })
  if (!store) return
  const owner = await User.findById(store.owner)
  // Only now does the applicant receive seller permissions.
  if (owner && owner.role === ROLES.CUSTOMER) {
    owner.role = ROLES.STORE_OWNER
    await owner.save()
  }
  const mail = owner ? await notify.notifyOwnerApproved(store, owner) : { success: false }
  res.json({ message: 'Store approved', store, emailSent: !!mail.success })
}

// Rejects a store application with a reason
const rejectStore = async (req, res) => {
  const reason = cleanReason(req.body && req.body.reason)
  const store = await transition(req, res, {
    from: [STORE_STATUS.PENDING],
    to: STORE_STATUS.REJECTED,
    extra: { rejectionReason: reason },
  })
  if (!store) return
  const owner = await User.findById(store.owner)
  const mail = owner ? await notify.notifyOwnerRejected(store, owner, reason) : { success: false }
  res.json({ message: 'Store rejected', store, emailSent: !!mail.success })
}

// Suspends a store with a reason
const suspendStore = async (req, res) => {
  const reason = cleanReason(req.body && req.body.reason)
  const store = await transition(req, res, {
    from: [STORE_STATUS.APPROVED],
    to: STORE_STATUS.SUSPENDED,
    extra: { suspensionReason: reason },
  })
  if (!store) return
  const owner = await User.findById(store.owner)
  const mail = owner ? await notify.notifyOwnerSuspended(store, owner, reason) : { success: false }
  res.json({ message: 'Store suspended', store, emailSent: !!mail.success })
}

// Reactivates a suspended store
const reactivateStore = async (req, res) => {
  const store = await transition(req, res, {
    from: [STORE_STATUS.SUSPENDED],
    to: STORE_STATUS.APPROVED,
    extra: { suspensionReason: '' },
  })
  if (!store) return
  const owner = await User.findById(store.owner)
  const mail = owner ? await notify.notifyOwnerReactivated(store, owner) : { success: false }
  res.json({ message: 'Store reactivated', store, emailSent: !!mail.success })
}

// Updates a store's details as admin
const updateStore = async (req, res) => {
  const files = req.files || {}
  // Rejects the request and deletes the uploaded images
  const fail = async (status, payload) => {
    await cleanupUploads(files)
    return res.status(status).json(payload)
  }
  const store = await Store.findById(req.params.id)
  if (!store) return fail(404, { message: 'Store not found' })

  const { errors, values } = validateStoreInput(req.body, { partial: true })
  await checkStoreUniqueness(values, store._id, errors)
  if (Object.keys(errors).length) return fail(400, { message: 'Please fix the highlighted fields', errors })

  const { contact, ...rest } = values
  Object.assign(store, rest)
  if (contact) store.contact = { ...(store.contact ? store.contact.toObject() : {}), ...contact }
  if (req.body.isFeatured !== undefined) store.isFeatured = req.body.isFeatured === true || req.body.isFeatured === 'true'
  if (files.logo && files.logo[0]) store.logo = files.logo[0].path
  if (files.coverImage && files.coverImage[0]) store.coverImage = files.coverImage[0].path
  try {
    await store.save()
  } catch (err) {
    if (isDuplicateKey(err)) return fail(409, { message: 'Store name or slug is already taken' })
    throw err
  }
  res.json({ message: 'Store updated', store })
}

// Deletes a store (only if it has no orders)
const deleteStore = async (req, res) => {
  const store = await Store.findById(req.params.id)
  if (!store) return res.status(404).json({ message: 'Store not found' })
  // Orders keep customers' purchase history; a store with orders can only be suspended.
  if (await Order.exists({ store: store._id })) {
    return res.status(409).json({
      message: 'This store already has orders and cannot be deleted. Suspend it instead.',
    })
  }
  await Promise.all([Product.deleteMany({ store: store._id }), Category.deleteMany({ store: store._id })])
  await Store.deleteOne({ _id: store._id })
  const owner = await User.findById(store.owner)
  if (owner && owner.role === ROLES.STORE_OWNER) {
    owner.role = ROLES.CUSTOMER
    await owner.save()
  }
  res.json({ message: 'Store deleted' })
}

// ================================== users ===================================

// Lists users with search and filtering
const getUsers = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 20, 100)
  const query = {}
  if (req.query.role && Object.values(ROLES).includes(req.query.role)) query.role = req.query.role
  const search = String(req.query.search || '').trim().slice(0, 60)
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    query.$or = [{ name: re }, { email: re }, { username: re }]
  }
  const [users, total] = await Promise.all([
    User.find(query).select('_id name email phone role isBanned').sort({ _id: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(query),
  ])
  const stores = await Store.find({ owner: { $in: users.map((u) => u._id) } }).select('owner name slug status')
  const storeByOwner = Object.fromEntries(stores.map((s) => [String(s.owner), s]))
  users.forEach((u) => {
    u.isAdmin = u.role === ROLES.SUPER_ADMIN
    u.store = storeByOwner[String(u._id)] || null
  })
  res.json({ message: 'all Users', users, usersCount: total, currentPage: page, totalPages: Math.ceil(total / limit) })
}

// Bans or unbans a user
const banUser = async (req, res) => {
  const userId = req.query.id || req.params.id
  if (!/^[a-f\d]{24}$/i.test(String(userId))) return res.status(400).json({ message: 'Invalid user id' })
  const user = await User.findById(userId)
  if (!user) return res.status(404).json({ message: 'User not found' })
  if (user.role === ROLES.SUPER_ADMIN) return res.status(403).json({ message: 'An administrator cannot be banned' })
  user.isBanned = !user.isBanned
  await user.save()
  res.status(200).json({ message: 'success', newStatus: user.isBanned })
}

// ================================== orders ==================================

// Lists all orders on the platform
const getOrders = async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 20, 100)
  const query = {}
  const status = req.params.status || req.query.status
  if (status && status !== 'all') {
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: `status must be one of: ${ORDER_STATUSES.join(', ')}` })
    query.status = status
  }
  if (req.query.store && /^[a-f\d]{24}$/i.test(req.query.store)) query.store = req.query.store
  const [orders, total] = await Promise.all([
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email')
      .populate('store', 'name slug'),
    Order.countDocuments(query),
  ])
  res.json({ message: 'all orders', orders, currentPage: page, totalPages: Math.ceil(total / limit), totalOrders: total })
}

// Returns the details of a single order
const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('userId', 'name email phone')
    .populate('store', 'name slug')
  if (!order) return res.status(404).json({ message: 'Order not found' })
  res.json({ message: 'order found', order })
}

// ================================ settings ==================================

// Returns the platform settings
const getSettings = async (req, res) => res.json({ settings: await PlatformSettings.get() })

// Updates the platform settings
const updateSettings = async (req, res) => {
  const { siteName, supportEmail, adminNotificationEmail, allowStoreApplications } = req.body || {}
  const errors = {}
  const update = {}
  if (siteName !== undefined) {
    if (typeof siteName !== 'string' || siteName.trim().length < 2 || siteName.trim().length > 60) errors.siteName = 'Site name must be 2-60 characters'
    else update.siteName = siteName.trim()
  }
  for (const [key, val] of Object.entries({ supportEmail, adminNotificationEmail })) {
    if (val === undefined) continue
    if (typeof val !== 'string' || (val.trim() && !validator.isEmail(val.trim()))) errors[key] = 'Invalid email'
    else update[key] = val.trim()
  }
  if (allowStoreApplications !== undefined) {
    if (typeof allowStoreApplications !== 'boolean') errors.allowStoreApplications = 'Must be true or false'
    else update.allowStoreApplications = allowStoreApplications
  }
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Invalid settings', errors })
  await PlatformSettings.get()
  const settings = await PlatformSettings.findOneAndUpdate({ key: 'default' }, { $set: update }, { new: true })
  res.json({ message: 'Settings saved', settings })
}

module.exports = {
  adminWelcome,
  getOverview,
  listStores,
  getStoreDetails,
  approveStore,
  rejectStore,
  suspendStore,
  reactivateStore,
  updateStore,
  deleteStore,
  getUsers,
  banUser,
  getOrders,
  getOrder,
  getSettings,
  updateSettings,
}
