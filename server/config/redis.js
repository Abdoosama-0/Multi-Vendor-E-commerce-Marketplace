// Redis connection: stores temporary OTP codes and password reset tokens

require('dotenv').config();
const { createClient } = require("redis");

const redis = createClient({
  url: process.env.REDIS_URL,
});

// Runs when the Redis connection succeeds
redis.on("connect", () => {
  console.log("✅ Connected to Redis");
});

// Logs any Redis error
redis.on("error", (err) => {
  console.error("❌ Redis error:", err);
});

// Important: open the connection
// Opens the Redis connection; the rest of the server keeps running if it fails
(async () => {
  try {
    await redis.connect();
  } catch (err) {
    // Redis only backs OTP / password-reset tokens; the rest of the API must still boot.
    console.error("❌ Redis connection failed:", err.message);
  }
})();

module.exports = redis;