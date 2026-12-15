// Store owner routes (/seller): categories, products, orders and store settings
const express = require('express')
const router = express.Router()
const c = require('../controllers/sellerControllers')
const upload = require('../config/multer')
const { isStoreOwner } = require('../Middleware/authMiddleware')
const { validateObjectId } = require('../utils/helpers')

// Approved store owners only; req.store is resolved from the session, never from the request.
router.use(isStoreOwner)

router.get('/overview', c.getOverview)

router.get('/categories', c.getCategories)
router.post('/categories', upload.single('categoryPhoto'), c.addCategory)
router.put('/categories/:id', validateObjectId('id'), upload.single('categoryPhoto'), c.updateCategory)
router.delete('/categories/:id', validateObjectId('id'), c.deleteCategory)

router.get('/products', c.listProducts)
router.get('/products/deleted', c.listProducts)
router.post('/products', upload.array('images', 8), c.addProduct)
router.get('/products/:id', validateObjectId('id'), c.getProduct)
router.patch('/products/:id', validateObjectId('id'), upload.array('images', 8), c.editProduct)
router.patch('/products/:id/stock', validateObjectId('id'), c.updateStock)
router.delete('/products/:id', validateObjectId('id'), c.deleteProduct)
router.post('/products/:id/restore', validateObjectId('id'), c.restoreProduct)

router.get('/orders', c.getOrders)
router.get('/orders/status/:status', c.getOrders)
router.get('/orders/:id', validateObjectId('id'), c.getOrder)
router.patch('/orders/:id/status', validateObjectId('id'), c.updateOrderStatus)

router.get('/store', c.getStoreSettings)
router.put(
  '/store',
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'coverImage', maxCount: 1 }]),
  c.updateStoreSettings
)

module.exports = router
