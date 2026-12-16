// MongoDB database connection
require('dotenv').config();

const mongoose = require('mongoose');
// Opens the database connection and logs the result
const connectDB=async()=>{
    try{
        await
mongoose.connect(process.env.MONGODB_URI)
console.log("✅ Connected to database ")

}catch(error){
    console.log("connection failed:", error.message)
}
}
connectDB(); 
