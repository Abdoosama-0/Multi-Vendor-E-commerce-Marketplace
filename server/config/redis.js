
require('dotenv').config();
const { createClient } = require("redis");

const redis = createClient({
  url: process.env.REDIS_URL,
});

redis.on("connect", () => {
  console.log("✅ Connected to Redis");
});

redis.on("error", (err) => {
  console.error("❌ Redis error:", err);
});

// 🔑 مهم: الاتصال
(async () => {
  try {
    await redis.connect();
  } catch (err) {
    // Redis only backs OTP / password-reset tokens; the rest of the API must still boot.
    console.error("❌ Redis connection failed:", err.message);
  }
})();

module.exports = redis;