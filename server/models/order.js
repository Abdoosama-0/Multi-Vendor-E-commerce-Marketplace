require('../config/mongo')
const mongoose = require('mongoose')
const Schema = mongoose.Schema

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
const orderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  checkoutId: { type: String, index: true },
  payment_method_id: { type: String },
  invoice_id: { type: String },
  invoice_key: { type: String },
  paymentStatus: { type: String },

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
})

orderSchema.index({ store: 1, status: 1, createdAt: -1 })
orderSchema.index({ userId: 1, status: 1, createdAt: -1 })
orderSchema.index({ invoice_id: 1 })

module.exports = mongoose.model('Order', orderSchema)
