// Store routes (/stores): browsing stores and their products, and applying to open a store
const express = require('express')
const router = express.Router()
const c = require('../controllers/storeControllers')
const upload = require('../config/multer')
const { isUser } = require('../Middleware/authMiddleware')

// Static paths first: "mine", "home" and "specializations" are reserved slugs.
router.get('/home', c.getMarketplaceHome)
router.get('/specializations', c.getSpecializations)
router.get('/mine', isUser, c.getMyStore)
router.post(
  '/apply',
  isUser,
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'coverImage', maxCount: 1 }]),
  c.applyForStore
)

router.get('/', c.listStores)
router.get('/:slug', c.getStore)
router.get('/:slug/products', c.getStoreProducts)
router.get('/:slug/products/:productSlug', c.getStoreProduct)

module.exports = router
