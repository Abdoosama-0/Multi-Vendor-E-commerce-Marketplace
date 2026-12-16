// Public pages for the shipping company: no account, the secret link from the email is the key
const Order = require('../models/order')
const { hashToken, isTokenShape, loadOrderForEmail } = require('../services/delivery')
const { notifyOrderDelivered } = require('../services/notifications')

const NOT_VALID = 'This delivery link is not valid'
const EXPIRED = 'This delivery link has expired. Please contact the store so it can confirm the delivery.'

const orderNo = (order) => String(order._id).slice(-8)

// Finds the order that belongs to the link, or answers with the reason it cannot be used
const findByToken = async (req, res) => {
  const { token } = req.params
  if (!isTokenShape(token)) {
    res.status(404).json({ message: NOT_VALID })
    return null
  }
  const order = await Order.findOne({ deliveryTokenHash: hashToken(token) })
    .select('+deliveryTokenExpires')
    .populate('store', 'name')
    .populate('userId', 'name phone')
  if (!order) res.status(404).json({ message: NOT_VALID })
  return order
}

// GET /delivery/:token – what the shipping company sees before confirming
const getDelivery = async (req, res) => {
  const order = await findByToken(req, res)
  if (!order) return
  const base = { number: orderNo(order), storeName: order.store && order.store.name, status: order.status }
  // after the order is finished the page shows only its status, not the customer's details
  if (order.status === 'delivered') return res.json({ order: { ...base, deliveredAt: order.deliveredAt } })
  if (order.status !== 'shipped') return res.json({ order: base })
  if (order.deliveryTokenExpires < new Date()) return res.status(410).json({ message: EXPIRED })
  res.json({
    order: {
      ...base,
      customerName: order.userId && order.userId.name,
      customerPhone: order.userId && order.userId.phone,
      address: order.address,
      products: order.products.map((p) => ({ title: p.title, quantity: p.quantity, price: p.price })),
      totalPrice: order.totalPrice,
      paymentMethod: order.paymentMethod,
      shippedAt: order.shippedAt,
    },
  })
}

// POST /delivery/:token/confirm – the shipping company confirms the delivery
const confirmDelivery = async (req, res) => {
  const { token } = req.params
  if (!isTokenShape(token)) return res.status(404).json({ message: NOT_VALID })
  // one atomic update: only a shipped order with a link that has not expired can become delivered
  const order = await Order.findOneAndUpdate(
    { deliveryTokenHash: hashToken(token), status: 'shipped', deliveryTokenExpires: { $gt: new Date() } },
    { $set: { status: 'delivered', deliveredAt: new Date(), deliveredBy: 'courier' } },
    { new: true }
  )
  if (!order) {
    const existing = await findByToken(req, res)
    if (!existing) return
    if (existing.status === 'delivered') return res.status(409).json({ message: 'This delivery was already confirmed', status: 'delivered' })
    if (existing.status === 'cancelled') return res.status(409).json({ message: 'This order was cancelled by the store', status: 'cancelled' })
    return res.status(410).json({ message: EXPIRED })
  }
  loadOrderForEmail(order._id).then((full) => notifyOrderDelivered(full)).catch((e) => console.error('delivery email:', e.message))
  res.json({ message: 'Thank you, the delivery is confirmed', order: { number: orderNo(order), status: order.status, deliveredAt: order.deliveredAt } })
}

module.exports = { getDelivery, confirmDelivery }
