// User database model: account data, role, cart and addresses
require('../config/mongo')
const bcrypt =require('bcrypt')
const mongoose=require('mongoose')
const { ROLES } = require('../config/constants')
const Schema=mongoose.Schema
// Address saved on the user account
const addressSchema = new mongoose.Schema({
    government: { type: String, required: true },
    city: { type: String, required: true },
    area :{ type: String, required: true },
    street: { type: String },
    buildingNumber: { type: Number },
    departmentNumber: { type: Number },
  
  });
// User fields
const userSchema=new Schema({
    googleId:{
          type:Number
    },
    name:{
        type:String,
        required: true

    },
    email:{
        type:String,
        required: true
    },

    username:{
        type:String,
        required: true
    },
 
    password:{
        type:String,
        required: false
    },

    role:{
        type:String,
        enum:Object.values(ROLES),
        default:ROLES.CUSTOMER
    },
    cart: [
        {
            _id: false,
          productId: {  type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
          quantity: { type: Number, required: true }
        }
      ],
      
    phone:{
        type:String,
        required: false
    },
    addresses: [addressSchema],
    isBanned:{
        type:Boolean,
        default:false
    },

})
userSchema.index({ role: 1 })
userSchema.index({ email: 1 })
userSchema.index({ username: 1 })
// Derived value so any code still reading `isAdmin` keeps working.
// Computed property: true when the user is an admin
userSchema.virtual('isAdmin').get(function () { return this.role === ROLES.SUPER_ADMIN })
// Compares the entered password with the stored hash
userSchema.methods.verifyPassword = async function(password) {
    return await bcrypt.compare(password, this.password);
  };
const User =mongoose.model('User',userSchema)
module.exports= User