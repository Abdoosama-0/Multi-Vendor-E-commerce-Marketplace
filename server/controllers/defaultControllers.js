require('dotenv').config()
const crypto = require('crypto')
const User = require('../models/user');
const Product = require('../models/product');
const Order = require('../models/order');
const { STORE_STATUS } = require('../config/constants')
const { notifyOrderPlaced } = require('../services/notifications')

const address = async (req, res) => {
  const { newAddress } = req.body;

  
  if (
    !newAddress ||
    !newAddress.government ||
    !newAddress.city|| !newAddress.area|| !newAddress.street|| !newAddress.departmentNumber
  ) {
    return res.status(400).json({ message: 'complete the data please' });
  }

  
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.addresses.push(newAddress);
    await user.save();

    return res.status(200).json({
      message: 'Address added successfully',
      addresses: user.addresses,
    });
  
};


const getAddressById =async (req,res)=>{
const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const addressId = req.params.addressId;
    const address = user.addresses.find((addr) => addr._id.toString() === addressId);

    if (!address) {
      return res.status(404).json({ message: 'Address not found' });
    }

    return res.status(200).json({ message: 'Success get address', address });
}

const updateAddress = async (req, res) => {
  const {
    government,
    city,
    area,
    street,
    buildingNumber,
    departmentNumber
  } = req.body.currentEditAddress;

     const addressId = req.params.addressId;

  if (!addressId) {
    return res.status(400).json({ message: 'Invalid address' });
  }

  const user = await User.findById(req.userId);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }


  const address = user.addresses.find((addr) => addr._id.toString() === addressId);

  if (!address) {
    return res.status(404).json({ message: 'Address not found' });
  }


  address.government = government || address.government;
  address.city = city || address.city;
  address.area = area || address.area;
  address.street = street || address.street;
  address.buildingNumber = buildingNumber || address.buildingNumber;
  address.departmentNumber = departmentNumber || address.departmentNumber;


  await user.save();

  return res.status(200).json({ message: 'Address updated successfully', address });
};






const deleteAddress = async (req, res) => {
     const addressId = req.params.addressId;

  if (!addressId) {
    return res.status(400).json({ message: 'Invalid request, an address is required' });
  }

  const user = await User.findById(req.userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const addressIndex = user.addresses.findIndex((addr) => addr._id.toString() === addressId);

  if (addressIndex === -1) {
    return res.status(404).json({ message: 'Address not found' });
  }

  // حذف العنوان من المصفوفة
  user.addresses.splice(addressIndex, 1);

  // حفظ التغييرات
  await user.save();

  return res.status(200).json({ message: 'Address deleted successfully', addresses: user.addresses });
};


const updateUserData = async (req,res)=>{
  const { username, email, name, phone } = req.body;
  const user = await User.findByIdAndUpdate(
    req.userId,
    {
      username,
      email,
      name,
      phone
    },
    {
      new: true,           
      runValidators: true
    }
  );

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.status(200).json({ user });
}




const userData = async (req,res)=>{
  const user = await User.findById(req.userId)
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  return res.status(200).json({ 
    username: user.username,
    email:user.email,
    name:user.name,
    isAdmin:user.isAdmin,
    phone:user.phone,
    addresses:user.addresses
   });
}


const deleteFromCart = async (req, res) => {
  const user = await User.findById(req.userId);
  const { productId } = req.body;

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }


  const productIndex = user.cart.findIndex(item => item.productId.toString() === productId);

  if (productIndex === -1) {
    return res.status(404).json({ message: 'Product not found in cart' });
  }

  
  user.cart.splice(productIndex, 1);

 
  await user.save();

  return res.status(200).json({ message: 'Product removed from cart successfully' });
};




const decreaseQuantity = async (req, res) => {
  const user = await User.findById(req.userId);
  const { productId } = req.body;

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

 
  const product = user.cart.find(item => item.productId.toString() === productId);
  
  if (!product) {
    return res.status(404).json({ message: 'Product not found in cart' });
  }

 

  if (product.quantity > 1) {
    product.quantity--;
    await user.save();
  } else {
    
    const productIndex = user.cart.findIndex(item => item.productId.toString() === productId);
    if (productIndex !== -1) {
      user.cart.splice(productIndex, 1);
      await user.save();
      return res.status(200).json({ message: 'Item removed from cart' });
    }
  }
 


  return res.status(200).json({ message: 'Quantity decreased successfully', quantity: product.quantity });
};

const addresses =async (req,res)=>{
  const user= await User.findById(req.userId)
  if(!user){
    return res.status(404).json({ message: 'User not found' });
  }
  return res.status(200).json({ message: 'succuss get addresses' ,addresses: user.addresses });
}


const clearCart = async (req, res) => {
 
    const userId = req.userId; // يجب أن تكون هذه القيمة متوفرة من الـ middleware مثل isUser

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.cart = []; // 🧹 تفريغ السلة
    await user.save();

    return res.status(200).json({ message: 'Cart cleared successfully',cart:  user.cart});
 
};


const getPaymentMethods = async (req, res) => {
  try {
    const response = await fetch("https://staging.fawaterk.com/api/v2/getPaymentmethods", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.FAWATERAK_API_KEY}`,
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: "Failed to fetch payment methods" });
    }

    const data = await response.json();

    
    res.status(200).json(data);
  } catch (error) {
    console.error("Error fetching payment methods:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


const executePayment = async (req, res) => {
  try {
    const {
      payment_method_id,
      cartTotal,
      currency,
      invoice_number,
      customer,
      cartItems,
    } = req.body;

    const body = {
      payment_method_id,
      cartTotal,
      currency,
      invoice_number,
      customer,
      redirectionUrls: {
        successUrl: "https://dev.fawaterk.com/success",
        failUrl: "https://dev.fawaterk.com/fail",
        pendingUrl: "https://dev.fawaterk.com/pending",
      },
      cartItems,
    };

    const response = await fetch(
      "https://staging.fawaterk.com/api/v2/invoiceInitPay",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            `Bearer ${process.env.FAWATERAK_API_KEY}`,
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: "Failed to execute payment" });
    }

    const data = await response.json();

    // رجّع الرد زي ما هو للـ frontend
    res.status(200).json(data);
  } catch (error) {
    console.error("Error executing payment:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};



// ============================== cart ==============================
// The cart lives on the user and holds products of any store; stores are only
// split at checkout.

const MAX_LINES = 50
const MAX_QTY = 1000
const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v))
const PAYMENT_METHODS = ['cash on delivery', 'Visa-Mastercard', 'Visa-Fawry']

const shapeCartItem = (item) => {
  const p = item.productId
  if (!p) return null
  const store = p.store && p.store._id ? p.store : null
  return {
    quantity: item.quantity,
    productId: {
      _id: p._id,
      title: p.title,
      slug: p.slug,
      price: p.price,
      imageUrls: p.imageUrls,
      quantity: p.quantity,
      availableQuantity: p.quantity,
      store: store ? { _id: store._id, name: store.name, slug: store.slug } : null,
      // Deleted product or a store that isn't APPROVED: shown in the cart but can't be bought.
      unavailable: p.isDeleted || !store || store.status !== STORE_STATUS.APPROVED,
    },
  }
}

const cart = async (req, res) => {
  const user = await User.findById(req.userId).populate({
    path: 'cart.productId',
    select: 'title slug price imageUrls quantity isDeleted store',
    populate: { path: 'store', select: 'name slug status' },
  })
  if (!user) return res.status(404).json({ message: 'user not found' })
  return res.status(200).json({ message: 'get user cart successfully', cart: user.cart.map(shapeCartItem).filter(Boolean) })
}

const addToCart = async (req, res) => {
  const { product } = req.body || {}
  if (!product || !isObjectId(product.productId)) return res.status(400).json({ message: 'wrong data' })
  const qty = product.quantity === undefined ? 1 : Number(product.quantity)
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return res.status(400).json({ message: 'wrong data' })

  const user = await User.findById(req.userId)
  if (!user) return res.status(404).json({ message: 'user not found' })

  const productInStock = await Product.findOne({ _id: product.productId, isDeleted: false }).populate('store', 'status')
  if (!productInStock || !productInStock.store || productInStock.store.status !== STORE_STATUS.APPROVED) {
    return res.status(404).json({ message: 'Product not found in stock' })
  }

  const existingItem = user.cart.find((item) => item.productId.toString() === product.productId)
  const wanted = (existingItem ? existingItem.quantity : 0) + qty
  if (wanted > productInStock.quantity) {
    return res.status(400).json({ message: `You can only buy: ${productInStock.quantity} items` })
  }

  if (existingItem) {
    existingItem.quantity = wanted
  } else {
    user.cart.push({ productId: product.productId, quantity: qty })
  }
  await user.save()
  return res.status(200).json({ message: 'Added to cart successfully', quantity: wanted })
}

const increaseQuantity = async (req, res) => {
  const { productId } = req.body || {}
  if (!isObjectId(productId)) return res.status(400).json({ message: 'wrong data' })
  const user = await User.findById(req.userId)
  if (!user) return res.status(404).json({ message: 'User not found' })

  const productInCart = user.cart.find((item) => item.productId.toString() === productId)
  if (!productInCart) return res.status(404).json({ message: 'Product not found in cart' })

  const productInStock = await Product.findOne({ _id: productId, isDeleted: false })
  if (!productInStock) return res.status(404).json({ message: 'Product not found in stock' })

  if (productInStock.quantity < productInCart.quantity + 1) {
    return res.status(400).json({ message: `You can only buy: ${productInStock.quantity} items` })
  }
  productInCart.quantity++
  await user.save()
  return res.status(200).json({ message: 'Quantity increased successfully', quantity: productInCart.quantity })
}

// ============================== checkout ==============================

// Atomically takes stock for every line. Each decrement is conditional on enough
// stock still being there, so two buyers can never both get the last unit.
// On failure everything already taken is given back.
const reserveStock = async (lines) => {
  const taken = []
  try {
    for (const line of lines) {
      const r = await Product.updateOne(
        { _id: line.productId, isDeleted: false, quantity: { $gte: line.quantity } },
        { $inc: { quantity: -line.quantity } }
      )
      if (r.modifiedCount !== 1) {
        const err = new Error(`Not enough stock for "${line.title}"`)
        err.status = 400
        throw err
      }
      taken.push(line)
    }
  } catch (err) {
    await releaseStock(taken)
    throw err
  }
}

const releaseStock = (lines) =>
  Promise.all(lines.map((l) => Product.updateOne({ _id: l.productId }, { $inc: { quantity: l.quantity } })))

const order = async (req, res) => {
  const { address, products } = req.body || {}
  const paymentMethod = (req.body && req.body.paymentMethod) || 'cash on delivery'
  const userId = req.userId

  if (!address || !address.government || !address.city || !address.area || !address.street || !address.departmentNumber) {
    return res.status(400).json({ message: 'complete the data please' })
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) return res.status(400).json({ message: 'not valid payment method' })
  if (!Array.isArray(products) || products.length === 0 || products.length > MAX_LINES) {
    return res.status(400).json({ message: 'Invalid request data' })
  }

  // Merge duplicate lines and validate shape. Prices are NEVER taken from the client.
  const wanted = new Map()
  for (const item of products) {
    const qty = Number(item && item.quantity)
    if (!item || !isObjectId(item.productId) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return res.status(400).json({ message: 'Invalid request data' })
    }
    wanted.set(item.productId, (wanted.get(item.productId) || 0) + qty)
  }

  const user = await User.findById(userId)
  if (!user) return res.status(404).json({ message: 'User not found' })

  const docs = await Product.find({ _id: { $in: [...wanted.keys()] } }).populate('store', 'name slug status owner')
  const lines = []
  for (const [productId, quantity] of wanted) {
    const p = docs.find((d) => d._id.toString() === productId)
    if (!p || p.isDeleted) return res.status(404).json({ message: `Product not found: ${productId}` })
    if (!p.store || p.store.status !== STORE_STATUS.APPROVED) {
      return res.status(400).json({ message: `"${p.title}" is not available right now` })
    }
    if (p.quantity < quantity) return res.status(400).json({ message: `you can just buy : ${p.quantity} of "${p.title}"` })
    lines.push({
      productId: p._id,
      store: p.store,
      title: p.title,
      image: p.imageUrls && p.imageUrls[0],
      price: p.price,
      quantity,
    })
  }

  let created = []
  let stockTaken = false
  try {
    await reserveStock(lines)
    stockTaken = true

    // One order per store.
    const checkoutId = crypto.randomUUID()
    const byStore = new Map()
    for (const l of lines) {
      const key = l.store._id.toString()
      if (!byStore.has(key)) byStore.set(key, { store: l.store, lines: [] })
      byStore.get(key).lines.push(l)
    }
    for (const { store, lines: storeLines } of byStore.values()) {
      created.push(
        await Order.create({
          userId,
          store: store._id,
          checkoutId,
          products: storeLines.map((l) => ({
            productId: l.productId,
            store: store._id,
            title: l.title,
            image: l.image,
            price: l.price,
            quantity: l.quantity,
          })),
          totalQuantity: storeLines.reduce((n, l) => n + l.quantity, 0),
          totalPrice: storeLines.reduce((n, l) => n + l.quantity * l.price, 0),
          address,
          paymentMethod,
          payment_method_id: '0',
          paymentStatus: 'pending',
        })
      )
    }

    // Online payment: ONE invoice for the whole basket, shared by all the per-store orders.
    let paymentData
    if (paymentMethod !== 'cash on delivery') {
      const payment_method_id = paymentMethod === 'Visa-Mastercard' ? 2 : 3
      const response = await fetch('https://staging.fawaterk.com/api/v2/invoiceInitPay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.FAWATERAK_API_KEY}` },
        body: JSON.stringify({
          payment_method_id,
          cartTotal: created.reduce((n, o) => n + o.totalPrice, 0),
          currency: 'EGP',
          customer: { first_name: user.name, last_name: 'none', email: user.email, phone: user.phone || 'none' },
          redirectionUrls: {
            successUrl: process.env.FRONT_URL,
            failUrl: 'https://dev.fawaterk.com/fail',
            pendingUrl: 'https://dev.fawaterk.com/pending',
          },
          cartItems: lines.map((l) => ({ name: l.title, price: l.price, quantity: l.quantity })),
        }),
      })
      if (!response.ok) {
        const err = new Error('Failed to execute payment')
        err.status = 502
        throw err
      }
      const data = await response.json()
      if (!data || !data.data) {
        const err = new Error('Failed to execute payment')
        err.status = 502
        throw err
      }
      await Order.updateMany(
        { checkoutId },
        { $set: { payment_method_id: String(payment_method_id), invoice_id: data.data.invoice_id, invoice_key: data.data.invoice_key } }
      )
      created = await Order.find({ checkoutId })
      paymentData = data.data.payment_data
    }

    // Bought items leave the user's saved cart.
    await User.updateOne({ _id: userId }, { $pull: { cart: { productId: { $in: lines.map((l) => l.productId) } } } })

    // Emails are best effort and never block the response.
    const owners = await User.find({ _id: { $in: [...byStore.values()].map((s) => s.store.owner) } })
    notifyOrderPlaced(
      user,
      created.map((o) => ({
        order: o,
        store: byStore.get(o.store.toString()).store,
        owner: owners.find((u) => u._id.toString() === byStore.get(o.store.toString()).store.owner.toString()),
      })).filter((e) => e.owner)
    )

    return res.status(200).json({
      message: 'Order placed successfully',
      checkoutId,
      orders: created,
      order: created[0], // legacy single-order field
      payment_data: paymentData,
    })
  } catch (err) {
    // Undo: no order may survive without its stock, and no stock may stay taken without an order.
    if (created.length) await Order.deleteMany({ _id: { $in: created.map((o) => o._id) } })
    if (stockTaken) await releaseStock(lines)
    if (err.status) return res.status(err.status).json({ message: err.message, error: err.message })
    throw err
  }
}

// ============================== customer orders ==============================

const getUserOrders = async (req, res) => {
  const { status } = req.params
  const query = { userId: req.userId }
  if (status && status !== 'all') {
    if (!['pending', 'shipped', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' })
    }
    query.status = status
  }
  // Always filtered by the authenticated user: customers can never list somebody else's orders.
  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .populate('products.productId', 'title price imageUrls slug')
    .populate('store', 'name slug')
  return res.status(200).json({ message: 'User orders retrieved successfully', orders })
}

const cancelOrder = async (req, res) => {
  const { orderId } = req.params
  if (!isObjectId(orderId)) return res.status(400).json({ message: 'orderId is required' })
  const existing = await Order.findOne({ _id: orderId, userId: req.userId })
  if (!existing) return res.status(404).json({ message: 'Order not found' })
  if (existing.status !== 'pending') return res.status(409).json({ message: 'Only pending orders can be cancelled' })
  if (existing.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'This order is already paid, please contact the store to cancel it' })
  }
  const order = await Order.findOneAndUpdate(
    { _id: orderId, userId: req.userId, status: 'pending' },
    { $set: { status: 'cancelled', cancelledBy: 'customer' } },
    { new: true }
  )
  if (!order) return res.status(409).json({ message: 'The order was changed, please reload' })
  await releaseStock(order.products)
  return res.status(200).json({ order })
}

const restoreOrder = async (req, res) => {
  const { orderId } = req.params
  if (!isObjectId(orderId)) return res.status(400).json({ message: 'orderId is required' })
  // Only an order this customer cancelled themselves can be brought back (not one cancelled by the store).
  const existing = await Order.findOne({ _id: orderId, userId: req.userId, status: 'cancelled', cancelledBy: 'customer' }).populate('store', 'status')
  if (!existing) return res.status(404).json({ message: 'Order not found' })
  if (!existing.store || existing.store.status !== STORE_STATUS.APPROVED) {
    return res.status(400).json({ message: 'This store is not available right now' })
  }
  try {
    await reserveStock(
      await Promise.all(
        existing.products.map(async (p) => {
          const prod = await Product.findById(p.productId).select('title')
          return { productId: p.productId, quantity: p.quantity, title: (prod && prod.title) || p.title }
        })
      )
    )
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message })
    throw err
  }
  const order = await Order.findOneAndUpdate(
    { _id: orderId, userId: req.userId, status: 'cancelled' },
    { $set: { status: 'pending' }, $unset: { cancelledBy: 1 } },
    { new: true }
  )
  if (!order) {
    await releaseStock(existing.products)
    return res.status(409).json({ message: 'The order was changed, please reload' })
  }
  return res.status(200).json({ order })
}

// ============================== payment webhook ==============================

const fawaterkWebhook = async (req, res) => {
  const data = req.body || {}
  console.log('Webhook data received:', data)

  if (data.invoice_status === 'paid') {
    const query = `InvoiceId=${data.invoice_id}&InvoiceKey=${data.invoice_key}&PaymentMethod=${data.payment_method}`
    const hash = crypto.createHmac('sha256', process.env.FAWATERAK_API_KEY).update(query).digest('hex')
    if (hash === data.hashKey) {
      console.log('✅ Hash Verified, Payment is Valid!')
      // One invoice can cover several per-store orders.
      const r = await Order.updateMany({ invoice_id: String(data.invoice_id) }, { $set: { paymentStatus: 'paid' } })
      if (!r.matchedCount) return res.status(404).json({ message: 'Order not found' })
    } else {
      console.log('❌ Hash Verification Failed!')
    }
  }

  if (data.status === 'EXPIRED') {
    const query = `referenceId=${data.referenceId}&PaymentMethod=${data.paymentMethod}`
    const hash = crypto.createHmac('sha256', process.env.FAWATERAK_API_KEY).update(query).digest('hex')
    console.log(hash === data.hashKey ? '✅ Hash Verified, Transaction Expired!' : '❌ Hash Verification Failed for Expired Transaction!')
  }
  res.sendStatus(200)
}

const welcomeUser = (req, res) => {
  res.status(200).json({ message: 'Welcome to the API' })
}

const logout = (req, res) => {
  res.clearCookie('access_token', { httpOnly: true, secure: true, sameSite: 'none' })
  return res.status(200).json({ message: 'Logged out successfully' })
}


module.exports={
  getPaymentMethods, executePayment, fawaterkWebhook,
  order, welcomeUser, address, cart, addToCart, clearCart, logout, addresses,
  cancelOrder, increaseQuantity, decreaseQuantity, deleteFromCart,
  userData, updateUserData, deleteAddress, updateAddress, getAddressById,
  getUserOrders, restoreOrder
}
