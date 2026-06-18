const Redis = require('ioredis');
const crypto = require('crypto');

const redis = new Redis(process.env.REDIS_URL);

redis.on('connect', () => {
  console.log('Redis connected!');
});

redis.on('error', (err) => {
  console.log('Redis error:', err);
});

// Query ko hash karo
const hashQuery = (query) => {
  return crypto.createHash('sha256').update(query).digest('hex');
};

// Cache middleware
const cacheMiddleware = async (req, res, next) => {
  const query = req.body.query;
  const key = hashQuery(query);

  const cached = await redis.get(key);

  if (cached) {
    console.log(`[CACHE HIT] key: ${key.slice(0, 8)}...`);
    return res.json({ answer: JSON.parse(cached), source: 'cache' });
  }

  console.log(`[CACHE MISS] Calling LLM...`);
  req.cacheKey = key;
  next();
};

// Cache me save karo
const saveToCache = async (key, value) => {
  await redis.set(key, JSON.stringify(value), 'EX', 172800);
};

module.exports = { redis, cacheMiddleware, saveToCache };