// Store routes (/stores): browsing stores and their products, and applying to open a store
const express = require('express')
const router = express.Router()
const c = require('../controllers/storeControllers')
const upload = require('../config/multer')
const { isUser } = require('../Middleware/authMiddleware')

// Static paths first: "mine", "home", "specializations", "search" and "browse" are reserved slugs.
router.get('/home', c.getMarketplaceHome)
router.get('/specializations', c.getSpecializations)
// Categories menu ("browse" is a reserved store slug)
router.get('/browse/menu', c.getBrowseMenu)
router.get('/browse/products', c.getBrowseProducts)
// Marketplace search ("search" is a reserved store slug)
router.get('/search/suggest', c.searchSuggestions)
router.get('/search/products', c.searchProducts)
router.get('/search/stores', c.searchStores)
router.get('/search/categories', c.searchCategories)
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
