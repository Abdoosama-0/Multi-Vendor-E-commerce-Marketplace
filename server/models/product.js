// Product database model: each product belongs to a store and a category
require('../config/mongo')
const mongoose = require('mongoose')
const Schema = mongoose.Schema

// Product fields
const productSchema = new Schema(
  {
    store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    slug: { type: String, required: true, trim: true },
    imageUrls: { type: [String], required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    price: { type: Number, required: true, min: 0 },
    details: { type: String, required: false, maxlength: 5000 },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    quantity: { type: Number, required: true, min: 0 },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
)

productSchema.index({ store: 1, slug: 1 }, { unique: true })
productSchema.index({ store: 1, isDeleted: 1, category: 1 })
productSchema.index({ store: 1, isDeleted: 1, quantity: 1 })
productSchema.index({ store: 1, isDeleted: 1, createdAt: -1 })

module.exports = mongoose.model('Product', productSchema)
