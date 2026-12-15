// Platform settings database model (a single document edited by the admin)
require('../config/mongo')
const mongoose = require('mongoose')

// Settings fields
const PlatformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    siteName: { type: String, default: 'FastStore', trim: true, maxlength: 60 },
    supportEmail: { type: String, default: '', trim: true },
    adminNotificationEmail: { type: String, default: '', trim: true },
    allowStoreApplications: { type: Boolean, default: true },
  },
  { timestamps: true }
)

// Returns the settings document, creating it with default values if missing
PlatformSettingsSchema.statics.get = async function () {
  return this.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { upsert: true, new: true }
  )
}

module.exports = mongoose.model('PlatformSettings', PlatformSettingsSchema)
