// Email notifications: decides when to send and to whom
const { sendMail } = require('../config/email')
const templates = require('./emailTemplates')
const User = require('../models/user')
const PlatformSettings = require('../models/platformSettings')
const { ROLES } = require('../config/constants')

/*
 * Domain-level notifications. Each function returns { success, error } and
 * never throws, so a mail outage can never break the request that triggered it.
 */

// Runs the send and catches errors so a failed email never breaks the request
const safe = async (fn) => {
  try {
    return await fn()
  } catch (error) {
    console.error('notification failed:', error.message)
    return { success: false, error }
  }
}

// Priority: SUPER_ADMIN_EMAIL env, then the platform setting, then every SUPER_ADMIN account.
// Determines which admin emails receive notifications
const adminRecipients = async () => {
  const set = new Set()
  if (process.env.SUPER_ADMIN_EMAIL) {
    process.env.SUPER_ADMIN_EMAIL.split(',').forEach((e) => e.trim() && set.add(e.trim()))
  }
  if (!set.size) {
    const settings = await PlatformSettings.get()
    if (settings.adminNotificationEmail) set.add(settings.adminNotificationEmail)
  }
  if (!set.size) {
    const admins = await User.find({ role: ROLES.SUPER_ADMIN }).select('email')
    admins.forEach((a) => a.email && set.add(a.email))
  }
  return [...set]
}

// Notifies the admin of a new store application
const notifyAdminNewApplication = (store, owner) =>
  safe(async () => {
    const to = await adminRecipients()
    const reviewUrl = `${templates.frontUrl()}/admin/stores/${store._id}`
    const mail = templates.newStoreApplication({ store, owner, reviewUrl })
    return sendMail({ to, ...mail })
  })

// Notifies the store owner that the application was approved
const notifyOwnerApproved = (store, owner) =>
  safe(() =>
    sendMail({
      to: owner.email,
      ...templates.storeApproved({
        store,
        owner,
        dashboardUrl: `${templates.frontUrl()}/dashboard`,
        storeUrl: `${templates.frontUrl()}/${store.slug}`,
      }),
    })
  )

// Notifies the store owner that the application was rejected, with the reason
const notifyOwnerRejected = (store, owner, reason) =>
  safe(() =>
    sendMail({
      to: owner.email,
      ...templates.storeRejected({ store, owner, reason, reapplyUrl: `${templates.frontUrl()}/create-store` }),
    })
  )

// Notifies the store owner that the store was suspended, with the reason
const notifyOwnerSuspended = (store, owner, reason) =>
  safe(() => sendMail({ to: owner.email, ...templates.storeSuspended({ store, owner, reason }) }))

// Notifies the store owner that the store is active again
const notifyOwnerReactivated = (store, owner) =>
  safe(() =>
    sendMail({
      to: owner.email,
      ...templates.storeReactivated({ store, owner, dashboardUrl: `${templates.frontUrl()}/dashboard` }),
    })
  )

// orders: [{ order, store, owner }] – one entry per store taking part in the checkout.
// After an order: emails each store involved and sends the customer a confirmation
const notifyOrderPlaced = (customer, entries) =>
  safe(async () => {
    await Promise.allSettled(
      entries.map(({ order, store, owner }) =>
        sendMail({
          to: owner.email,
          ...templates.newOrderForSeller({
            store,
            owner,
            order,
            customer,
            ordersUrl: `${templates.frontUrl()}/dashboard/orders`,
          }),
        })
      )
    )
    return sendMail({
      to: customer.email,
      ...templates.orderConfirmation({
        customer,
        ordersUrl: `${templates.frontUrl()}/userOrders`,
        orders: entries.map(({ order, store }) => ({
          storeName: store.name,
          products: order.products,
          totalPrice: order.totalPrice,
        })),
      }),
    })
  })

// order must have userId (name, email, phone) and store (name, owner name / email) populated.
// When an order is shipped: sends the delivery request to the shipping company
// and tells the customer. Returns the result of the shipping company email.
const notifyOrderShipped = (order, confirmUrl, expiresAt) =>
  safe(async () => {
    const customer = order.userId
    const store = order.store
    const ordersUrl = `${templates.frontUrl()}/userOrders`
    await safe(() => sendMail({ to: customer.email, ...templates.orderShipped({ customer, store, order, ordersUrl }) }))
    return sendMail({ to: order.courierEmail, ...templates.courierShipment({ store, order, customer, confirmUrl, expiresAt }) })
  })

// When an order is delivered: tells the customer and, if the shipping company confirmed it, the store owner
const notifyOrderDelivered = (order) =>
  safe(async () => {
    const customer = order.userId
    const store = order.store
    const jobs = [
      sendMail({ to: customer.email, ...templates.orderDelivered({ customer, store, order, ordersUrl: `${templates.frontUrl()}/userOrders` }) }),
    ]
    if (order.deliveredBy === 'courier' && store.owner && store.owner.email) {
      jobs.push(
        sendMail({
          to: store.owner.email,
          ...templates.orderDeliveredSeller({ store, owner: store.owner, order, customer, ordersUrl: `${templates.frontUrl()}/dashboard/orders/${order._id}` }),
        })
      )
    }
    await Promise.allSettled(jobs)
    return { success: true }
  })

module.exports = {
  adminRecipients,
  notifyAdminNewApplication,
  notifyOwnerApproved,
  notifyOwnerRejected,
  notifyOwnerSuspended,
  notifyOwnerReactivated,
  notifyOrderPlaced,
  notifyOrderShipped,
  notifyOrderDelivered,
}
