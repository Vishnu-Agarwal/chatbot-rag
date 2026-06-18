const express = require('express');
const dotenv = require('dotenv');
const { redis, cacheMiddleware, saveToCache } = require('./middleware/cache');

dotenv.config();

const app = express();
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'RAG Chatbot running!' });
});

// Chat route — cache middleware lagaya
app.post('/chat', cacheMiddleware, async (req, res) => {
  const query = req.body.query;

  // Abhi OpenAI nahi hai — fake answer de rahe hain test ke liye
  const fakeAnswer = `You asked: "${query}" — OpenAI yahaan aayega baad me`;

  // Redis me save karo
  await saveToCache(req.cacheKey, fakeAnswer);

  res.json({ answer: fakeAnswer, source: 'llm' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});