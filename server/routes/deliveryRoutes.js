// Delivery routes (/delivery): used by shipping companies through the secret link in their email
const express = require('express')
const router = express.Router()
const c = require('../controllers/deliveryControllers')

router.get('/:token', c.getDelivery)
router.post('/:token/confirm', c.confirmDelivery)

module.exports = router
