# AI Chat Board ✦

HTML-based smart chat assistant — English aur Urdu dono mein baat karein, awaaz se bhi, aur apni imagination ki pictures bhi banayein!

## Features / Khasoosiyat

- **💬 Smart Chat** — ChatGPT jaisa AI assistant, har masle mein guide karta hai
- **🌐 Urdu + English** — Dono zubaanon mein baat karein, AI same language mein jawab deta hai
- **🎤 Voice Chat** — Mic button se awaaz mein baat karein (Speech-to-Text)
- **🔊 Auto Speak** — AI ke jawab automatically sunai dete hain (Text-to-Speech)
- **🎨 Image Generation** — Prompt likh kar apni imagination ki tasveer banayein (DALL-E)
- **📋 Chat History** — Purani chats save rehti hain

## Quick Start / Shuru Kaise Karein

### Option 1: Direct Browser (Sab se Aasan)

1. `index.html` file ko **Chrome browser** mein kholein (voice ke liye Chrome best hai)
2. **Settings** button par click karein
3. Apni **OpenAI API Key** daalein → [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
4. Chat shuru karein!

### Option 2: Local Server

```bash
cd ai-chat-board
npm install
npm start
```

Phir browser mein kholein: **http://localhost:3000**

`.env` file mein API key daal sakte hain:
```
OPENAI_API_KEY=sk-your-key-here
```

## API Key Kaise Hasil Karein

1. [platform.openai.com](https://platform.openai.com) par account banayein
2. **API Keys** section mein jayein
3. **Create new secret key** par click karein
4. Key copy karke Settings mein paste karein

> Note: OpenAI API paid hai — thodi fees lagti hai usage par. GPT-4o Mini sasta option hai.

## Voice Chat Kaise Use Karein

1. Input box ke paas **🎤 Mic button** par click karein
2. Urdu ya English mein boliye
3. AI automatically sun kar jawab dega (Auto Speak ON hone par)
4. Sidebar mein language select kar sakte hain: Urdu / English / Auto

## Image Banane Ke Liye

1. Sidebar mein **Image** mode select karein
2. Apni tasveer describe karein, jaise:
   - `"A beautiful sunset over Karachi beach, digital art style"`
   - `"Lahore ki galiyan, purani architecture, watercolor painting"`
3. Enter dabayein — tasveer generate ho jayegi!

## Browser Support

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Chat | ✅ | ✅ | ✅ | ✅ |
| Voice Input | ✅ | ✅ | ❌ | ⚠️ |
| Voice Output | ✅ | ✅ | ✅ | ✅ |
| Image Gen | ✅ | ✅ | ✅ | ✅ |

**Voice ke liye Chrome ya Edge best hai.**

## Project Structure

```
ai-chat-board/
├── index.html      # Main chat UI
├── css/style.css   # Styling
├── js/app.js       # Chat, voice, image logic
├── server.js       # Optional Node.js server
└── package.json
```

---

Made with ❤️ for Urdu & English speakers
