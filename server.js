const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname)));

const SYSTEM_PROMPT = `You are a helpful, friendly AI assistant. Respond in the same language the user writes in:
- Urdu (اردو) → respond in Urdu script
- English → respond in English
- Mixed → match their style
Help with everything: programming, science, life advice, creative writing, and more. Be warm and thorough.`;

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY || req.headers['x-api-key'];
  if (!apiKey) return res.status(401).json({ error: 'API key required' });

  try {
    const { messages, model = 'gpt-4o-mini' } = req.body;
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 2000,
        temperature: 0.7,
      }),
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/image', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY || req.headers['x-api-key'];
  if (!apiKey) return res.status(401).json({ error: 'API key required' });

  try {
    const { prompt, model = 'dall-e-3' } = req.body;
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        size: model === 'dall-e-3' ? '1024x1024' : '512x512',
        ...(model === 'dall-e-3' ? { quality: 'standard' } : {}),
      }),
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n✦ AI Chat Board running at http://localhost:${PORT}`);
  console.log('  Open this URL in Chrome for best voice support.\n');
});
