// Admin routes (/admin): stores, users, orders and settings
const express = require('express')
const router = express.Router()
const c = require('../controllers/adminControllers')
const upload = require('../config/multer')
const { isAdmin } = require('../Middleware/authMiddleware')
const { validateObjectId } = require('../utils/helpers')

// Everything under /admin is SUPER_ADMIN only (checked against the database).
router.use(isAdmin)

router.get('/adminWelcome', c.adminWelcome)
router.get('/overview', c.getOverview)

router.get('/stores', c.listStores)
router.get('/stores/:id', validateObjectId('id'), c.getStoreDetails)
router.post('/stores/:id/approve', validateObjectId('id'), c.approveStore)
router.post('/stores/:id/reject', validateObjectId('id'), c.rejectStore)
router.post('/stores/:id/suspend', validateObjectId('id'), c.suspendStore)
router.post('/stores/:id/reactivate', validateObjectId('id'), c.reactivateStore)
router.patch(
  '/stores/:id',
  validateObjectId('id'),
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'coverImage', maxCount: 1 }]),
  c.updateStore
)
router.delete('/stores/:id', validateObjectId('id'), c.deleteStore)

router.get('/getUsers', c.getUsers)
router.patch('/banUser', c.banUser)

router.get('/getOrders/:status', c.getOrders)
router.get('/orders', c.getOrders)
router.get('/orders/:id', validateObjectId('id'), c.getOrder)

router.get('/settings', c.getSettings)
router.put('/settings', c.updateSettings)

module.exports = router
