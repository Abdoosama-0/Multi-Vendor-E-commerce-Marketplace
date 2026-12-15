// Category database model: each category belongs to one store
require('../config/mongo')
const mongoose = require('mongoose')
const Schema = mongoose.Schema

// Category fields
const CategorySchema = new Schema(
  {
    store: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    categoryPhoto: { type: String, default: '' },
  },
  { timestamps: true }
)

// Names only need to be unique inside one store.
CategorySchema.index({ store: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })

module.exports = mongoose.model('Category', CategorySchema)
