// Constants shared across the project: roles, store statuses, specializations, reserved slugs and order statuses
const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  CUSTOMER: 'CUSTOMER',
  STORE_OWNER: 'STORE_OWNER',
})

const STORE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
})

const SPECIALIZATIONS = [
  'Supplements',
  'Electronics',
  'Clothing',
  'Food',
  'Beauty',
  'Home & Garden',
  'Sports',
  'Books',
  'Toys',
  'Other',
]

// The first URL segment of the client app is a storefront slug, so anything
// that is (or may become) a top-level route can never be used as a store slug.
const RESERVED_SLUGS = [
  'admin', 'dashboard', 'auth', 'login', 'register', 'cart', 'api',
  'stores', 'store', 'mine', 'userdata', 'userorders', 'orders', 'create-store',
  'checkout', 'settings', 'static', 'public', '_next', 'favicon', 'faststore',
  'logout', 'products', 'search', 'browse', 'delivery', 'about', 'contact', 'help', 'support',
]

const ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled']

// What a store owner may do to an order. Delivered / cancelled are final.
const ORDER_TRANSITIONS = {
  pending: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const LOW_STOCK_THRESHOLD = 5

// How long the shipping company's "confirm delivery" link keeps working
const DELIVERY_LINK_DAYS = 14

module.exports = {
  ROLES,
  STORE_STATUS,
  SPECIALIZATIONS,
  RESERVED_SLUGS,
  ORDER_STATUSES,
  ORDER_TRANSITIONS,
  LOW_STOCK_THRESHOLD,
  DELIVERY_LINK_DAYS,
}
