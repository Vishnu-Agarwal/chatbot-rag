const express = require('express');
const dotenv = require('dotenv');
const { redis, cacheMiddleware, saveToCache, recordLatency, getP95, latencies } = require('./middleware/cache');

dotenv.config();

const app = express();
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'RAG Chatbot running!' });
});

// Chat route
app.post('/chat', cacheMiddleware, async (req, res) => {
  const query = req.body.query;

  // Abhi OpenAI nahi — fake answer (cache miss case)
  const fakeAnswer = `You asked: "${query}" — OpenAI yahaan aayega baad me`;

  await saveToCache(req.cacheKey, fakeAnswer);

  // Latency calculate karo — yahan kyunki LLM call yahi complete hua
  const latency = Date.now() - req.startTime;
  recordLatency(latency);
  console.log(`[CACHE MISS] ${latency}ms`);

  res.json({ answer: fakeAnswer, source: 'llm' });
});

// Stats route — p95 dikhayega
app.get('/stats', (req, res) => {
  res.json({
    totalRequests: latencies.length,
    p95Latency: `${getP95()}ms`,
    allLatencies: latencies
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});