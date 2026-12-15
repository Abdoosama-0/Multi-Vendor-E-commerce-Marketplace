// Store data validation (used by the application form, seller settings and admin editing)
const validator = require('validator')
const Store = require('../models/store')
const { SPECIALIZATIONS, RESERVED_SLUGS } = require('../config/constants')
const { STORE_SLUG_RE } = require('../utils/helpers')

// Cleans a value and returns it as a trimmed string
const str = (v) => (typeof v === 'string' ? v.trim() : '')

/*
 * Validates the store form shared by the application, the seller settings page
 * and the admin editor. With `partial` only the supplied fields are checked.
 * Returns { errors: {field: message}, values: {...cleaned} }.
 */
// Validates the store fields and returns the errors and cleaned values
const validateStoreInput = (body = {}, { partial = false, allowSlug = true } = {}) => {
  const errors = {}
  const values = {}
  // Checks whether this field was sent in the request
  const has = (k) => body[k] !== undefined

  if (!partial || has('name')) {
    const name = str(body.name).replace(/\s+/g, ' ')
    if (name.length < 3 || name.length > 60) errors.name = 'Store name must be between 3 and 60 characters'
    else values.name = name
  }

  if (allowSlug && (!partial || has('slug'))) {
    const slug = str(body.slug).toLowerCase()
    if (slug.length < 3 || slug.length > 40) errors.slug = 'Slug must be between 3 and 40 characters'
    else if (!STORE_SLUG_RE.test(slug)) errors.slug = 'Slug may only contain lowercase letters, numbers and single hyphens'
    else if (RESERVED_SLUGS.includes(slug)) errors.slug = 'This slug is reserved, please choose another one'
    else values.slug = slug
  }

  if (!partial || has('description')) {
    const description = str(body.description)
    if (description.length < 10 || description.length > 1000)
      errors.description = 'Description must be between 10 and 1000 characters'
    else values.description = description
  }

  if (!partial || has('specialization')) {
    const specialization = str(body.specialization)
    if (!SPECIALIZATIONS.includes(specialization)) errors.specialization = 'Please choose a valid specialization'
    else values.specialization = specialization
  }

  const contact = {}
  if (!partial || has('contactEmail')) {
    const email = str(body.contactEmail)
    if (!validator.isEmail(email)) errors.contactEmail = 'A valid contact email is required'
    else contact.email = email.toLowerCase()
  }
  if (has('contactPhone')) {
    const phone = str(body.contactPhone)
    if (phone && !/^\+?[\d\s\-()]{6,20}$/.test(phone)) errors.contactPhone = 'Invalid phone number'
    else contact.phone = phone
  }
  if (has('contactAddress')) {
    const address = str(body.contactAddress)
    if (address.length > 300) errors.contactAddress = 'Address is too long'
    else contact.address = address
  }
  if (has('website')) {
    const website = str(body.website)
    if (website && !validator.isURL(website, { protocols: ['http', 'https'], require_protocol: true }))
      errors.website = 'Website must be a full URL starting with http:// or https://'
    else contact.website = website
  }
  if (Object.keys(contact).length) values.contact = contact

  return { errors, values }
}

// Adds uniqueness errors (name is case-insensitive). `excludeId` lets a store keep its own values.
// Checks that the store name and slug are not already taken
const checkStoreUniqueness = async ({ name, slug }, excludeId, errors = {}) => {
  const exclude = excludeId ? { _id: { $ne: excludeId } } : {}
  if (slug && (await Store.exists({ slug, ...exclude }))) errors.slug = 'This slug is already taken'
  if (name && (await Store.exists({ name, ...exclude }).collation({ locale: 'en', strength: 2 })))
    errors.name = 'A store with this name already exists'
  return errors
}

module.exports = { validateStoreInput, checkStoreUniqueness }
