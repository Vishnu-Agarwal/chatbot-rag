const Redis = require('ioredis');
const crypto = require('crypto');

const redis = new Redis(process.env.REDIS_URL);

redis.on('connect', () => {
  console.log('Redis connected!');
});

redis.on('error', (err) => {
  console.log('Redis error:', err);
});

// Latency store karne ke liye array
const latencies = [];

const hashQuery = (query) => {
  return crypto.createHash('sha256').update(query).digest('hex');
};

// Latency record karo
const recordLatency = (ms) => {
  latencies.push(ms);
  if (latencies.length > 100) {
    latencies.shift(); // sabse purana hatao, sirf last 100 rakho
  }
};

// p95 calculate karo
const getP95 = () => {
  if (latencies.length === 0) return 0;
  
  const sorted = [...latencies].sort((a, b) => a - b);
  const index = Math.floor(sorted.length * 0.95);
  return sorted[index];
};

const cacheMiddleware = async (req, res, next) => {
  const startTime = Date.now();
  const query = req.body.query;
  const key = hashQuery(query);

  const cached = await redis.get(key);

  if (cached) {
    const latency = Date.now() - startTime;
    recordLatency(latency);
    console.log(`[CACHE HIT] ${latency}ms`);
    return res.json({ answer: JSON.parse(cached), source: 'cache' });
  }

  console.log(`[CACHE MISS] Calling LLM...`);
  req.cacheKey = key;
  req.startTime = startTime;
  next();
};

const saveToCache = async (key, value) => {
  await redis.set(key, JSON.stringify(value), 'EX', 172800);
};

module.exports = { redis, cacheMiddleware, saveToCache, recordLatency, getP95, latencies };