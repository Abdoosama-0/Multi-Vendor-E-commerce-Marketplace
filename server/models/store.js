// Store database model: store details, its owner and approval status
require('../config/mongo')
const mongoose = require('mongoose')
const { STORE_STATUS, SPECIALIZATIONS } = require('../config/constants')
const Schema = mongoose.Schema

// Store fields
const StoreSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
    slug: { type: String, required: true, trim: true, lowercase: true, minlength: 3, maxlength: 40 },
    logo: { type: String, required: true },
    coverImage: { type: String, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    specialization: { type: String, required: true, enum: SPECIALIZATIONS },
    // Exactly one owner, and (unique index below) one store per owner.
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: Object.values(STORE_STATUS), default: STORE_STATUS.PENDING },
    rejectionReason: { type: String, default: '' },
    suspensionReason: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false },
    contact: {
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, trim: true },
      address: { type: String, trim: true, maxlength: 300 },
      website: { type: String, trim: true, maxlength: 200 },
    },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    adminNotification: {
      sent: { type: Boolean, default: false },
      error: { type: String, default: '' },
    },
  },
  { timestamps: true }
)

StoreSchema.index({ slug: 1 }, { unique: true })
// Case-insensitive uniqueness: "Muscular" and "muscular" are the same name.
StoreSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })
StoreSchema.index({ owner: 1 }, { unique: true })
StoreSchema.index({ status: 1, createdAt: -1 })
StoreSchema.index({ status: 1, specialization: 1 })
StoreSchema.index({ status: 1, isFeatured: 1 })

module.exports = mongoose.model('Store', StoreSchema)
