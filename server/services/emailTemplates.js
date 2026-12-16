// Email templates (layout and content) sent by the site
const { escapeHtml: esc } = require('../utils/helpers')

/*
 * Reusable, FastStore-branded email templates. Every piece of user supplied
 * text goes through escapeHtml, so a store named "<script>" cannot inject
 * markup into the administrator's inbox.
 */

const BRAND = {
  dark: '#0f172a',
  primary: '#4f46e5',
  muted: '#64748b',
  border: '#e2e8f0',
  bg: '#f1f5f9',
}

// Returns the frontend URL
const frontUrl = () => (process.env.FRONT_URL || 'http://localhost:3000').replace(/\/$/, '')

// Builds an HTML button for an email
const button = (label, url) => `
  <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 8px;">
    <tr><td style="background:${BRAND.primary};border-radius:8px;">
      <a href="${esc(url)}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;font-family:Arial,Helvetica,sans-serif;">${esc(label)}</a>
    </td></tr>
  </table>
  <p style="font-size:12px;color:${BRAND.muted};margin:8px 0 0;">If the button does not work, copy this link:<br><a href="${esc(url)}" style="color:${BRAND.primary};word-break:break-all;">${esc(url)}</a></p>`

// Builds a "label: value" row in an email table
const row = (label, value) => `
  <tr>
    <td style="padding:8px 12px;border-bottom:1px solid ${BRAND.border};color:${BRAND.muted};font-size:13px;width:150px;vertical-align:top;">${esc(label)}</td>
    <td style="padding:8px 12px;border-bottom:1px solid ${BRAND.border};color:${BRAND.dark};font-size:14px;vertical-align:top;">${value}</td>
  </tr>`

// Common layout shared by all emails
const layout = ({ preheader = '', heading, body }) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:Arial,Helvetica,sans-serif;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.bg};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${BRAND.border};">
        <tr><td style="background:${BRAND.dark};padding:22px 28px;">
          <span style="font-size:26px;font-weight:800;color:#ffffff;font-style:italic;letter-spacing:.5px;">fast<span style="color:#818cf8;">Store</span></span>
        </td></tr>
        <tr><td style="padding:28px;">
          <h1 style="margin:0 0 16px;font-size:22px;color:${BRAND.dark};">${esc(heading)}</h1>
          ${body}
        </td></tr>
        <tr><td style="padding:18px 28px;background:#f8fafc;border-top:1px solid ${BRAND.border};font-size:12px;color:${BRAND.muted};">
          You are receiving this email because of activity on FastStore, the multi-vendor marketplace.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`

// Formats a date into a readable form
const formatDate = (d) =>
  new Date(d || Date.now()).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC'

// Builds an HTML image for an email if the URL exists
const image = (url, alt, style) =>
  url ? `<img src="${esc(url)}" alt="${esc(alt)}" style="${style}">` : '<em style="color:#94a3b8">not provided</em>'

// ---------------------------------------------------------------------------

// Email to the admin: a new store application was submitted
const newStoreApplication = ({ store, owner, reviewUrl }) => ({
  subject: 'New Store Application – FastStore',
  html: layout({
    preheader: `${store.name} applied to join FastStore`,
    heading: 'New store application',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;margin:0 0 16px;">
        <strong>${esc(owner.name)}</strong> has applied to open a store on FastStore and is waiting for your review.
      </p>
      <div style="margin:0 0 16px;border-radius:10px;overflow:hidden;border:1px solid ${BRAND.border};">
        ${image(store.coverImage, 'Store cover image', 'display:block;width:100%;max-height:200px;object-fit:cover;')}
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid ${BRAND.border};border-radius:8px;border-collapse:separate;">
        ${row('Logo', image(store.logo, 'Store logo', 'width:72px;height:72px;object-fit:cover;border-radius:10px;border:1px solid ' + BRAND.border))}
        ${row('Store name', `<strong>${esc(store.name)}</strong>`)}
        ${row('Store slug', `<code>${esc(store.slug)}</code>`)}
        ${row('Specialization', esc(store.specialization))}
        ${row('Description', esc(store.description).replace(/\n/g, '<br>'))}
        ${row('Owner name', esc(owner.name))}
        ${row('Owner email', `<a href="mailto:${esc(owner.email)}" style="color:${BRAND.primary};">${esc(owner.email)}</a>`)}
        ${row('Submitted', esc(formatDate(store.submittedAt)))}
      </table>
      ${button('Review application', reviewUrl)}`,
  }),
  text: `New store application: ${store.name} (${store.slug}) by ${owner.name} <${owner.email}>. Review it: ${reviewUrl}`,
})

// Email to the store owner: your application was approved
const storeApproved = ({ store, owner, dashboardUrl, storeUrl }) => ({
  subject: `Your store "${store.name}" has been approved – FastStore`,
  html: layout({
    preheader: 'Your store is live on FastStore',
    heading: 'Congratulations, your store is approved 🎉',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)},</p>
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">
        <strong>${esc(store.name)}</strong> is now live and visible to every FastStore customer. You can start
        adding categories and products from your seller dashboard.
      </p>
      <p style="font-size:14px;color:${BRAND.muted};">Your storefront: <a href="${esc(storeUrl)}" style="color:${BRAND.primary};">${esc(storeUrl)}</a></p>
      ${button('Open seller dashboard', dashboardUrl)}`,
  }),
  text: `Your store ${store.name} was approved. Dashboard: ${dashboardUrl} — Storefront: ${storeUrl}`,
})

// Email to the store owner: your application was rejected
const storeRejected = ({ store, owner, reason, reapplyUrl }) => ({
  subject: `Update on your store application "${store.name}" – FastStore`,
  html: layout({
    preheader: 'Your store application was not approved',
    heading: 'Your store application was not approved',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)},</p>
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">
        Unfortunately we could not approve <strong>${esc(store.name)}</strong> at this time.
      </p>
      ${
        reason
          ? `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px 16px;color:#991b1b;font-size:14px;line-height:1.6;"><strong>Reason</strong><br>${esc(reason).replace(/\n/g, '<br>')}</div>`
          : ''
      }
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">You are welcome to fix the points above and submit a new application.</p>
      ${button('Update my application', reapplyUrl)}`,
  }),
  text: `Your store application "${store.name}" was rejected.${reason ? ' Reason: ' + reason : ''} Re-apply: ${reapplyUrl}`,
})

// Email to the store owner: your store was suspended
const storeSuspended = ({ store, owner, reason }) => ({
  subject: `Your store "${store.name}" has been suspended – FastStore`,
  html: layout({
    preheader: 'Your store is temporarily hidden',
    heading: 'Your store has been suspended',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)},</p>
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">
        <strong>${esc(store.name)}</strong> is hidden from the marketplace and can't receive orders until a platform
        administrator reactivates it.
      </p>
      ${
        reason
          ? `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:14px 16px;color:#92400e;font-size:14px;"><strong>Reason</strong><br>${esc(reason).replace(/\n/g, '<br>')}</div>`
          : ''
      }`,
  }),
  text: `Your store ${store.name} has been suspended.${reason ? ' Reason: ' + reason : ''}`,
})

// Email to the store owner: your store was reactivated
const storeReactivated = ({ store, owner, dashboardUrl }) => ({
  subject: `Your store "${store.name}" is active again – FastStore`,
  html: layout({
    preheader: 'Your store is live again',
    heading: 'Your store is active again',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)}, <strong>${esc(store.name)}</strong> has been reactivated and is visible to customers again.</p>
      ${button('Open seller dashboard', dashboardUrl)}`,
  }),
  text: `Your store ${store.name} has been reactivated. Dashboard: ${dashboardUrl}`,
})

// Email to the store owner: you have a new order
const newOrderForSeller = ({ store, owner, order, customer, ordersUrl }) => ({
  subject: `New order for ${store.name} – FastStore`,
  html: layout({
    preheader: `${order.totalQuantity} item(s) – ${order.totalPrice} EGP`,
    heading: 'You have a new order',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)}, <strong>${esc(customer.name)}</strong> just ordered from <strong>${esc(store.name)}</strong>.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid ${BRAND.border};border-radius:8px;border-collapse:separate;">
        ${order.products.map((p) => row(esc(p.title), `${esc(p.quantity)} × ${esc(p.price)} EGP`)).join('')}
        ${row('Total', `<strong>${esc(order.totalPrice)} EGP</strong>`)}
        ${row('Payment', esc(order.paymentMethod))}
        ${row('Ship to', esc([order.address.government, order.address.city, order.address.area, order.address.street].filter(Boolean).join(', ')))}
      </table>
      ${button('Manage orders', ordersUrl)}`,
  }),
  text: `New order for ${store.name} from ${customer.name}: ${order.totalPrice} EGP. ${ordersUrl}`,
})

// Email to the customer: order confirmation
const orderConfirmation = ({ customer, orders, ordersUrl }) => ({
  subject: 'Your FastStore order is confirmed',
  html: layout({
    preheader: 'Thanks for your order',
    heading: 'Thank you for your order',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(customer.name)}, we received your order. Each store prepares and ships its own items${
        orders.length > 1 ? `, so you will receive ${orders.length} separate deliveries` : ''
      }.</p>
      ${orders
        .map(
          (o) => `
        <p style="margin:18px 0 6px;font-weight:700;color:${BRAND.dark};">${esc(o.storeName)}</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid ${BRAND.border};border-radius:8px;border-collapse:separate;">
          ${o.products.map((p) => row(esc(p.title), `${esc(p.quantity)} × ${esc(p.price)} EGP`)).join('')}
          ${row('Subtotal', `<strong>${esc(o.totalPrice)} EGP</strong>`)}
        </table>`
        )
        .join('')}
      ${button('Track my orders', ordersUrl)}`,
  }),
  text: `Thanks for your order. Track it: ${ordersUrl}`,
})

// Full delivery address on one line
const fullAddress = (a = {}) =>
  [a.government, a.city, a.area, a.street, a.buildingNumber && `Building ${a.buildingNumber}`, a.departmentNumber && `Apt ${a.departmentNumber}`]
    .filter(Boolean)
    .join(', ')

// Table of the ordered items and the total
const itemsTable = (order, totalLabel = 'Total') => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid ${BRAND.border};border-radius:8px;border-collapse:separate;">
    ${order.products.map((p) => row(esc(p.title), `${esc(p.quantity)} × ${esc(p.price)} EGP`)).join('')}
    ${row(totalLabel, `<strong>${esc(order.totalPrice)} EGP</strong>`)}
  </table>`

const orderNo = (order) => String(order._id).slice(-8)

// Email to the shipping company: delivery details and the "confirm delivery" button
const courierShipment = ({ store, order, customer, confirmUrl, expiresAt }) => ({
  subject: `Delivery request #${orderNo(order)} from ${store.name} – FastStore`,
  html: layout({
    preheader: `Collect ${order.totalPrice} EGP cash on delivery`,
    heading: 'New delivery request',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;"><strong>${esc(store.name)}</strong> has handed you order <strong>#${esc(orderNo(order))}</strong> to deliver.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid ${BRAND.border};border-radius:8px;border-collapse:separate;margin-bottom:16px;">
        ${row('Customer', esc(customer.name))}
        ${row('Phone', esc(customer.phone || '-'))}
        ${row('Address', esc(fullAddress(order.address)))}
        ${row('Collect (cash)', `<strong>${esc(order.totalPrice)} EGP</strong>`)}
      </table>
      ${itemsTable(order)}
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;margin-top:20px;">After you hand the order to the customer, press the button below and confirm on the page that opens.</p>
      ${button('Confirm delivery', confirmUrl)}
      <p style="font-size:12px;color:${BRAND.muted};">This link is only for you and works until ${esc(formatDate(expiresAt))}. Do not forward it.</p>`,
  }),
  text: `Delivery request #${orderNo(order)} from ${store.name}. Customer: ${customer.name}, ${customer.phone || '-'}. Address: ${fullAddress(order.address)}. Collect ${order.totalPrice} EGP. After delivery confirm here: ${confirmUrl}`,
})

// Email to the customer: the order left the store
const orderShipped = ({ customer, store, order, ordersUrl }) => ({
  subject: `Your order from ${store.name} is on its way – FastStore`,
  html: layout({
    preheader: 'Your order was handed to the shipping company',
    heading: 'Your order is on its way',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(customer.name)}, <strong>${esc(store.name)}</strong> has handed your order <strong>#${esc(orderNo(order))}</strong> to the shipping company. Please have <strong>${esc(order.totalPrice)} EGP</strong> ready to pay on delivery.</p>
      ${itemsTable(order)}
      ${button('View my orders', ordersUrl)}`,
  }),
  text: `Your order #${orderNo(order)} from ${store.name} is on its way. Pay ${order.totalPrice} EGP on delivery. ${ordersUrl}`,
})

// Email to the customer: the order was delivered
const orderDelivered = ({ customer, store, order, ordersUrl }) => ({
  subject: `Your order from ${store.name} was delivered – FastStore`,
  html: layout({
    preheader: 'Thank you for shopping on FastStore',
    heading: 'Your order was delivered',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(customer.name)}, your order <strong>#${esc(orderNo(order))}</strong> from <strong>${esc(store.name)}</strong> was delivered. Thank you for shopping on FastStore.</p>
      ${itemsTable(order)}
      ${button('View my orders', ordersUrl)}`,
  }),
  text: `Your order #${orderNo(order)} from ${store.name} was delivered. Thank you! ${ordersUrl}`,
})

// Email to the store owner: the shipping company confirmed the delivery
const orderDeliveredSeller = ({ store, owner, order, customer, ordersUrl }) => ({
  subject: `Order #${orderNo(order)} was delivered – FastStore`,
  html: layout({
    preheader: `${order.totalPrice} EGP collected on delivery`,
    heading: 'Order delivered',
    body: `
      <p style="color:${BRAND.dark};font-size:15px;line-height:1.6;">Hi ${esc(owner.name)}, the shipping company confirmed that order <strong>#${esc(orderNo(order))}</strong> for <strong>${esc(customer.name)}</strong> was delivered.</p>
      ${itemsTable(order)}
      ${button('Manage orders', ordersUrl)}`,
  }),
  text: `Order #${orderNo(order)} for ${customer.name} was delivered. ${ordersUrl}`,
})

module.exports = {
  frontUrl,
  newStoreApplication,
  storeApproved,
  storeRejected,
  storeSuspended,
  storeReactivated,
  newOrderForSeller,
  orderConfirmation,
  courierShipment,
  orderShipped,
  orderDelivered,
  orderDeliveredSeller,
}
