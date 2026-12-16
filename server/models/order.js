// Order database model: products, address, totals and order status
require('../config/mongo')
const mongoose = require('mongoose')
const Schema = mongoose.Schema

// Shipping address saved inside the order
const addressSchema = new Schema({
  government: { type: String, required: true },
  city: { type: String, required: true },
  area: { type: String, required: true },
  street: { type: String },
  buildingNumber: { type: String },
  departmentNumber: { type: String },
})

// One Order always belongs to exactly one store. A checkout containing products
// from several stores creates one Order per store, linked by checkoutId.
// Order fields
const orderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  checkoutId: { type: String, index: true },

  products: [
    {
      _id: false,
      productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
      store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
      // Snapshot taken at purchase time: later price/title edits must not rewrite history.
      title: { type: String },
      image: { type: String },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true },
    },
  ],
  status: { type: String, enum: ['pending', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
  cancelledBy: { type: String, enum: ['customer', 'store', 'admin'] },
  createdAt: { type: Date, default: Date.now },
  totalQuantity: { type: Number, default: 0 },
  totalPrice: { type: Number, default: 0 },
  address: { type: addressSchema, required: true },
  paymentMethod: { type: String, default: 'cash on delivery' },

  // Delivery by a shipping company that has no account: when the store ships the order,
  // the company gets an email with a secret link to confirm the delivery.
  courierEmail: { type: String },
  // only a hash of the secret is stored, so the link cannot be rebuilt from the database
  deliveryTokenHash: { type: String, select: false },
  deliveryTokenExpires: { type: Date, select: false },
  shippedAt: { type: Date },
  deliveredAt: { type: Date },
  deliveredBy: { type: String, enum: ['courier', 'store'] },
})

orderSchema.index({ store: 1, status: 1, createdAt: -1 })
orderSchema.index({ userId: 1, status: 1, createdAt: -1 })
orderSchema.index({ deliveryTokenHash: 1 }, { sparse: true })

module.exports = mongoose.model('Order', orderSchema)
