// Account logic: register, email verification, login, password reset and Google
require('dotenv').config()
const User=require('../models/user')
const Store=require('../models/store')
const { resolveUser } = require('../Middleware/authMiddleware')
const passport=require('passport')

const bcrypt=require('bcrypt')
const validator = require('validator');
const redis = require('../config/redis')
const crypto = require("crypto");
const {transporter, sendEmailWithLink } = require("../config/email");
const nodemailer = require("nodemailer");

//=========================================
const jwt=require('jsonwebtoken');
const { error } = require('console');


//=========================================================================

// Username and password login: merges the guest cart into the account cart and sets the cookie
const localLogin = (req, res, next) => {
  passport.authenticate('local', { session: false }, async(err, user, info) => {
    
      if (err) return res.status(500).json({ message: "Server error", error: err }) 
      if (!user) return res.status(401).json({ message: info?.message|| "Invalid username or password" }) //err

        const cart=req.body.cart||[]
      
      const editUser =await User.findById(user._id)
      if (!editUser) return res.status(401).json({ message: "User not found" })
const mergedCart = [...editUser.cart, ...cart];
const uniqueCart = Array.from(
  new Map(
    mergedCart.map((item) => [
      typeof item.productId === 'object' ? item.productId._id.toString() : item.productId.toString(),
      { 
        productId: typeof item.productId === 'object' ? item.productId._id : item.productId,
        quantity: item.quantity 
      }
    ])
  ).values()
);

editUser.cart = uniqueCart;
await editUser.save();

       const Payload={userID:user._id.toString(),role:user.role}
      
      const accessToken = jwt.sign(Payload, process.env.SECRET_TOKEN);
      
   
      res.cookie("access_token", accessToken, { httpOnly: true, secure: true,sameSite: "none" , maxAge: 1000 * 60 * 60 * 24 * 365 * 100}); 
//d
      return res.json({message:'welcome ', isAdmin:user.isAdmin, role:user.role ,accessToken})
  })(req, res, next)
}

// Registration: validates the data and emails an OTP code
const register = async (req, res) => {
  try {
    const { name, email, username, password, phone } = req.body;

    if (!name || !email || !username || !password || !phone) {
      return res.status(400).json({ message: "Complete all fields" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email" });
    }

    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "Email already used" });
    }

    if (await User.findOne({ username })) {
      return res.status(400).json({ message: "Username already used" });
    }

    if (!validator.isStrongPassword(password)) {
      return res.status(400).json({ message: "Weak password" });
    }

    // ================= OTP =================
    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save in Redis
    await redis.set(
      `OTP:${email}`,
      JSON.stringify({
        otp,
        name,
        username,
        email,
        password: hashedPassword,
        phone,
      }),
      { EX: 300 } // expires after 5 minutes
    );

    // ================= SEND EMAIL =================
    const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Verify your email",
    text: `Your verification code is: ${otp}`
  });
//===========================================
    return res.status(200).json({
      message: "OTP sent to email successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};
// Verifies the OTP code, then creates the account
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  const userDataB = await redis.get(`OTP:${email}`);
  if (!userDataB) {
    return res.status(400).json({ message: "OTP expired or not found" });
  }
  const userData = JSON.parse(userDataB);


  if (userData.otp !== otp) {
    return res.status(400).json({ message: "Invalid OTP" });
  }


  const newUser = new User({
    phone:userData.phone,
    name: userData.name,
    email: userData.email,
    username: userData.username,
    password: userData.password
  });
  await newUser.save();


  await redis.del(`OTP:${email}`); 

  res.json({ message: "Email verified and registration completed successfully. Please login." });
};

// Emails a password reset link (valid for 3 minutes)
const RESET_TTL_SECONDS = 60 * 15 // the reset link works for 15 minutes

const forgetPassword = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : ''
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    const isUser = await User.findOne({ email })
    if (!isUser) {
      return res.status(404).json({ message: "email not found" })
    }
    const token = crypto.randomBytes(32).toString("hex");
    await redis.set(`reset:${token}`, email, { EX: RESET_TTL_SECONDS });

    // FRONT_URL is the site address; without it the link would start with "undefined"
    const frontUrl = (process.env.FRONT_URL || 'http://localhost:3000').replace(/\/$/, '')
    const linkUrl = `${frontUrl}/auth/recreatePassword?token=${token}`;
    const response = await sendEmailWithLink(email, "Reset password", "click here to Reset password", linkUrl);

    if (!response.success) {
      await redis.del(`reset:${token}`);
      return res.status(500).json({ message: "Failed to send the email, please try again later" });
    }
    return res.status(200).json({ message: "Email sent successfully. If you do not see it in your inbox, please check your spam or junk folder." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
}

// Changes the password using the token from the link
const recreatePassword = async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : ''
    if (!token) {
      return res.status(400).json({ message: "Token is required" });
    }
    const email = await redis.get(`reset:${token}`);
    if (!email) {
      return res.status(400).json({ message: "This reset link is invalid or has expired, please request a new one" });
    }

    const { newPassword } = req.body
    if (typeof newPassword !== 'string' || !validator.isStrongPassword(newPassword)) {
      return res.status(400).json({ message: "Password must be at least 8 characters long and include at least 1 lowercase letter, 1 uppercase letter, 1 number, and 1 special character." })
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Email not found" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await redis.del(`reset:${token}`); // the link can be used only once

    return res.status(200).json({ message: "password recreated successfully, go back to login page" })
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
}

//=========================================================================
// Redirects the user to the Google sign-in page
const googleAuth = passport.authenticate("google", { scope: ["profile", "email"] });
//----------
// Handles the Google callback, sets the cookie and returns the user to the site
const googleAuthCallback = async (req, res, next) => {
  passport.authenticate("google", { session: false }, async (err, user, info) => {
    if (err ) {
      console.log(err)
      return res.status(400).json({ message: "Google authentication failed" });
    }
  if ( !user) {
      return res.status(400).json({ message: "Google authentication failed1" });
    }


    //==========================================
 const payload = { userID: user._id.toString(), role: user.role };
      
      const accessToken = jwt.sign(payload, process.env.SECRET_TOKEN);
      
   
      // Same cookie options as the normal login, so the browser sends it from the deployed front end
      res.cookie("access_token", accessToken, { httpOnly: true, secure: true, sameSite: "none", maxAge: 1000 * 60 * 60 * 24 * 365 * 100 });

    //==========================================
    const frontUrl = (process.env.FRONT_URL || 'http://localhost:3000').replace(/\/$/, '')
    return res.redirect(`${frontUrl}/`)



  })(req, res, next);
};



// Always answered from the database so a changed role / approved store shows up immediately.
// Returns the current user, their role and their store
const isAuth = async (req, res) => {
  const user = await resolveUser(req, res)
  if (!user) return
  const store = await Store.findOne({ owner: user._id }).select('name slug status rejectionReason logo')
  return res.status(200).json({
    message: "authenticated",
    isAdmin: user.role === 'SUPER_ADMIN',
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    store: store || null,
  })
};

module.exports={register,localLogin,verifyOtp,forgetPassword,recreatePassword,isAuth,googleAuth, googleAuthCallback}
