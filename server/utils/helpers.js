// Small helper functions used in many places
const mongoose = require('mongoose')

// Escapes search text before using it in a Regex
const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Escapes text before putting it in HTML (prevents code injection)
const escapeHtml = (s = '') =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

// Unicode aware so Arabic product titles still produce a readable slug.
// Turns a title into a URL-friendly slug (supports Arabic)
const slugify = (text = '') =>
  String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

const STORE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Calculates page number, page size and items to skip (pagination)
const parsePaging = (query, defaultLimit = 20, maxLimit = 50) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit)
  return { page, limit, skip: (page - 1) * limit }
}

// A malformed ObjectId would surface as a 500 CastError. Reject it up front as a 400.
// Rejects the request if the ID in the URL is malformed
const validateObjectId = (...names) => (req, res, next) => {
  for (const name of names) {
    if (!mongoose.isValidObjectId(req.params[name])) {
      return res.status(400).json({ message: `Invalid ${name}` })
    }
  }
  next()
}

// Best-effort removal of files multer already pushed to Cloudinary when the
// request is rejected afterwards.
// Deletes uploaded images from Cloudinary when the request is rejected after upload
const cleanupUploads = async (files) => {
  try {
    const list = Array.isArray(files) ? files : Object.values(files || {}).flat()
    if (!list.length) return
    const cloudinary = require('cloudinary').v2
    await Promise.allSettled(
      list.filter((f) => f && f.filename).map((f) => cloudinary.uploader.destroy(f.filename))
    )
  } catch (e) {
    console.error('upload cleanup failed', e.message)
  }
}

// Checks whether the error is a duplicate value in the database
const isDuplicateKey = (err) => err && (err.code === 11000 || err.code === 11001)

module.exports = {
  escapeRegex,
  escapeHtml,
  slugify,
  STORE_SLUG_RE,
  parsePaging,
  validateObjectId,
  cleanupUploads,
  isDuplicateKey,
}
