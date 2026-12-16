// Secret "confirm delivery" links for shipping companies that have no account
const crypto = require('crypto')
const Order = require('../models/order')
const { DELIVERY_LINK_DAYS } = require('../config/constants')
const { frontUrl } = require('./emailTemplates')

// Only the hash is saved, so someone reading the database cannot rebuild the link
const hashToken = (raw) => crypto.createHash('sha256').update(raw).digest('hex')

// A random secret that is practically impossible to guess
const newDeliveryToken = () => {
  const raw = crypto.randomBytes(32).toString('hex')
  return { raw, hash: hashToken(raw), expires: new Date(Date.now() + DELIVERY_LINK_DAYS * 24 * 60 * 60 * 1000) }
}

// A token is 64 lowercase hex characters; anything else is rejected before touching the database
const isTokenShape = (t) => typeof t === 'string' && /^[a-f0-9]{64}$/.test(t)

const confirmUrl = (raw) => `${frontUrl()}/delivery/confirm?token=${raw}`

// Loads an order with what the emails need: customer and store with its owner
const loadOrderForEmail = (id) =>
  Order.findById(id)
    .populate('userId', 'name email phone')
    .populate({ path: 'store', select: 'name slug owner', populate: { path: 'owner', select: 'name email' } })

module.exports = { hashToken, newDeliveryToken, isTokenShape, confirmUrl, loadOrderForEmail }
