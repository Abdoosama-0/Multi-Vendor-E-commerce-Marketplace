// Server entry point: sets up Express and global middleware, mounts the route groups, then starts the server
//============================Dependencies===============================
const express = require('express');

const cookieParser = require("cookie-parser");
require('./config/mongo')

const cors = require('cors');
const app = express();
//========================connect to redis================================
const redis = require("./config/redis") 
//========================Global Middleware===============================


app.use(cors({
    // origin: process.env.Client_URL||'http://localhost:3000',
      // Decides which origins may call the server (currently allows any origin)
      origin: (origin, callback) => {
    callback(null, true); // Allow any origin
  },
    credentials: true,
  }));
app.use(cookieParser())
app.use(express.json()) 

const passport =require('./config/passport')
app.use(passport.initialize())

//=======================Route Handlers========================



const authRoutes=require('./routes/authRoutes')
app.use('/auth',authRoutes)

const adminRoutes=require('./routes/adminRoutes')
app.use('/admin',adminRoutes)

const storeRoutes=require('./routes/storeRoutes')
app.use('/stores',storeRoutes)

const sellerRoutes=require('./routes/sellerRoutes')
app.use('/seller',sellerRoutes)

const deliveryRoutes=require('./routes/deliveryRoutes')
app.use('/delivery',deliveryRoutes)

const defaultRoutes=require('./routes/defaultRoutes')
app.use('/',defaultRoutes)
//=======================Basic Route========================

// Simple response on the root path to confirm the server is running
app.get('/', (req, res) => {
    res.send('Hello, World!');
});

//================================ error handler middleware=============================
require('./Middleware/errorMiddleware')(app)





// ==================== Start Server ====================
const PORT = process.env.Server_PORT || 5000;
app.listen(PORT, () => {
    console.log(`Express server running at http://localhost:${PORT}/`);
});
