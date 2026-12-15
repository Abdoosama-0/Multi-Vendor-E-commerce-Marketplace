// Authentication and authorization: identifies the user and checks access to each route
const jwt = require('jsonwebtoken')
const User = require('../models/user')
const Store = require('../models/store')
const { ROLES, STORE_STATUS } = require('../config/constants')

/*
 * Authorization is always decided server-side from the database, never from
 * claims in the token: a stale or forged `role` in a JWT grants nothing.
 */

// Resolves the user behind the access_token cookie. Returns null (and sends the
// response) when the request is not authenticated.
// Gets the user from the access_token cookie; responds with an error and returns null if not logged in or banned
const resolveUser = async (req, res) => {
  const token = req.cookies && req.cookies.access_token
  if (!token) {
    res.status(401).json({ message: 'Unauthorized, you must have accessToken to do this' })
    return null
  }
  let payload
  try {
    payload = jwt.verify(token, process.env.SECRET_TOKEN)
  } catch (error) {
    res.status(403).json({ message: 'invalid token' })
    return null
  }
  const user = payload && (await User.findById(payload.userID))
  if (!user) {
    res.status(401).json({ message: 'user not found' })
    return null
  }
  if (user.isBanned) {
    res.status(403).json({ message: 'sorry your account has been banned by admin' })
    return null
  }
  return user
}

// Attaches the user data to the request for the controllers
const attachUser = (req, user) => {
  req.user = user
  req.userId = user._id.toString()
  req.userID = req.userId // legacy alias used by older controllers
}

// Any logged-in, non-banned user.
// Allows any logged-in user who is not banned
const isUser = async (req, res, next) => {
  try {
    const user = await resolveUser(req, res)
    if (!user) return
    attachUser(req, user)
    next()
  } catch (error) {
    next(error)
  }
}

// Platform administrator only.
// Allows the administrator (SUPER_ADMIN) only
const isAdmin = async (req, res, next) => {
  try {
    const user = await resolveUser(req, res)
    if (!user) return
    if (user.role !== ROLES.SUPER_ADMIN) {
      return res.status(403).json({ message: 'you are not admin' })
    }
    attachUser(req, user)
    next()
  } catch (error) {
    next(error)
  }
}

/*
 * Seller access. The store is looked up from the authenticated user, never
 * from an id supplied by the client, so a store owner cannot point a request at
 * somebody else's store. Controllers must scope every query by `req.store._id`.
 */
// Allows approved store owners only and sets their store on req.store
const isStoreOwner = async (req, res, next) => {
  try {
    const user = await resolveUser(req, res)
    if (!user) return
    if (user.role !== ROLES.STORE_OWNER && user.role !== ROLES.SUPER_ADMIN) {
      return res.status(403).json({ message: 'You do not have a store yet', code: 'NO_STORE' })
    }
    const store = await Store.findOne({ owner: user._id })
    if (!store) {
      return res.status(403).json({ message: 'You do not have a store yet', code: 'NO_STORE' })
    }
    if (store.status !== STORE_STATUS.APPROVED) {
      return res.status(403).json({
        message: `Your store is ${store.status.toLowerCase()}`,
        code: 'STORE_NOT_APPROVED',
        status: store.status,
      })
    }
    attachUser(req, user)
    req.store = store
    next()
  } catch (error) {
    next(error)
  }
}

module.exports = { isAdmin, isUser, isStoreOwner, resolveUser }
