'use strict';

const App = {
  mode: 'chat',
  lang: 'auto',
  autoSpeak: true,
  isListening: false,
  isSpeaking: false,
  isLoading: false,
  conversations: [],
  currentConvId: null,
  recognition: null,

  settings: {
    apiKey: '',
    model: 'gpt-4o-mini',
    imageModel: 'dall-e-3',
  },

  systemPrompt: `You are a helpful, friendly AI assistant. You MUST respond in the same language the user writes in:
- If user writes in Urdu (اردو), respond fully in Urdu using proper Urdu script.
- If user writes in English, respond in English.
- If mixed, match their style.

You help with everything: programming, science, life advice, creative writing, homework, business, health info (with disclaimers), and more.
Be warm, clear, and thorough. Use markdown formatting when helpful.
For Urdu responses, write naturally in Urdu script (not Roman Urdu unless user uses Roman Urdu).`,

  init() {
    this.loadSettings();
    this.loadConversations();
    this.bindEvents();
    this.initSpeech();
    this.renderHistory();
    this.updateUI();
  },

  loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem('aichat_settings') || '{}');
      Object.assign(this.settings, saved);
      document.getElementById('apiKeyInput').value = this.settings.apiKey || '';
      document.getElementById('modelSelect').value = this.settings.model;
      document.getElementById('imageModelSelect').value = this.settings.imageModel;
      document.getElementById('autoSpeak').checked = this.autoSpeak;
    } catch {}
  },

  saveSettings() {
    this.settings.apiKey = document.getElementById('apiKeyInput').value.trim();
    this.settings.model = document.getElementById('modelSelect').value;
    this.settings.imageModel = document.getElementById('imageModelSelect').value;
    localStorage.setItem('aichat_settings', JSON.stringify(this.settings));
    this.showToast('Settings saved! / Settings mehfooz!', 'success');
    document.getElementById('settingsModal').hidden = true;
  },

  loadConversations() {
    try {
      this.conversations = JSON.parse(localStorage.getItem('aichat_conversations') || '[]');
    } catch {
      this.conversations = [];
    }
  },

  saveConversations() {
    localStorage.setItem('aichat_conversations', JSON.stringify(this.conversations.slice(0, 50)));
  },

  getCurrentConv() {
    return this.conversations.find(c => c.id === this.currentConvId);
  },

  newConversation() {
    const conv = {
      id: Date.now().toString(),
      title: 'Nayi Chat',
      messages: [],
      createdAt: new Date().toISOString(),
    };
    this.conversations.unshift(conv);
    this.currentConvId = conv.id;
    this.saveConversations();
    this.renderHistory();
    this.clearMessages();
    this.showWelcome(true);
  },

  bindEvents() {
    document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
    document.getElementById('messageInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });
    document.getElementById('messageInput').addEventListener('input', (e) => {
      this.autoResize(e.target);
      document.getElementById('sendBtn').disabled = !e.target.value.trim() || this.isLoading;
    });

    document.getElementById('voiceBtn').addEventListener('click', () => this.toggleVoice());
    document.getElementById('newChatBtn').addEventListener('click', () => this.newConversation());

    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => this.setMode(tab.dataset.mode));
    });

    document.getElementById('langSelect').addEventListener('change', (e) => {
      this.lang = e.target.value;
    });

    document.getElementById('autoSpeak').addEventListener('change', (e) => {
      this.autoSpeak = e.target.checked;
    });

    document.getElementById('settingsBtn').addEventListener('click', () => {
      document.getElementById('settingsModal').hidden = false;
    });
    document.getElementById('closeSettings').addEventListener('click', () => {
      document.getElementById('settingsModal').hidden = true;
    });
    document.getElementById('saveSettings').addEventListener('click', () => this.saveSettings());

    document.getElementById('menuBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    document.querySelectorAll('.welcome-card').forEach(card => {
      card.addEventListener('click', () => {
        const prompt = card.dataset.prompt;
        if (prompt.includes('sunset') || prompt.includes('art') || prompt.includes('picture') || prompt.includes('banao')) {
          this.setMode('image');
        }
        document.getElementById('messageInput').value = prompt;
        document.getElementById('sendBtn').disabled = false;
        this.sendMessage();
      });
    });

    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('settingsModal')) {
        document.getElementById('settingsModal').hidden = true;
      }
    });
  },

  initSpeech() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;

    this.recognition.onstart = () => {
      this.isListening = true;
      document.getElementById('voiceBtn').classList.add('listening');
      document.getElementById('voiceIndicator').hidden = false;
      document.querySelector('.mic-icon').hidden = true;
      document.querySelector('.stop-icon').hidden = false;
    };

    this.recognition.onend = () => {
      this.isListening = false;
      document.getElementById('voiceBtn').classList.remove('listening');
      document.getElementById('voiceIndicator').hidden = true;
      document.querySelector('.mic-icon').hidden = false;
      document.querySelector('.stop-icon').hidden = true;
    };

    this.recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const input = document.getElementById('messageInput');
      input.value = transcript;
      this.autoResize(input);
      document.getElementById('sendBtn').disabled = !transcript.trim();

      if (event.results[event.results.length - 1].isFinal) {
        setTimeout(() => this.sendMessage(), 300);
      }
    };

    this.recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        this.showToast('Mic error: ' + event.error, 'error');
      }
    };
  },

  toggleVoice() {
    if (!this.recognition) {
      this.showToast('Voice not supported in this browser. Chrome use karein.', 'error');
      return;
    }

    if (this.isListening) {
      this.recognition.stop();
      return;
    }

    const langMap = { ur: 'ur-PK', en: 'en-US', auto: 'ur-PK' };
    this.recognition.lang = langMap[this.lang] || 'ur-PK';

    try {
      this.recognition.start();
    } catch {
      this.recognition.stop();
      setTimeout(() => this.recognition.start(), 200);
    }
  },

  speak(text) {
    if (!this.autoSpeak || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, ' code block ')
      .replace(/`[^`]+`/g, '')
      .replace(/[#*_~\[\]()]/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    if (!clean) return;

    const utterance = new SpeechSynthesisUtterance(clean.slice(0, 500));
    const isUrdu = /[\u0600-\u06FF]/.test(clean);
    utterance.lang = isUrdu ? 'ur-PK' : 'en-US';
    utterance.rate = 0.95;

    utterance.onstart = () => {
      this.isSpeaking = true;
      document.getElementById('voiceBtn').classList.add('speaking');
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      document.getElementById('voiceBtn').classList.remove('speaking');
    };

    window.speechSynthesis.speak(utterance);
  },

  setMode(mode) {
    this.mode = mode;
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));

    const badge = document.getElementById('modeBadge');
    const hint = document.getElementById('inputHint');
    const input = document.getElementById('messageInput');

    if (mode === 'image') {
      badge.textContent = '🎨 Image Mode';
      input.placeholder = 'Apni imagination describe karein... / Describe your image...';
      hint.textContent = 'Enter se picture generate hogi · Be detailed for better results';
    } else {
      badge.textContent = '💬 Chat Mode';
      input.placeholder = 'Apna sawal likhein... / Type your message...';
      hint.textContent = 'Enter bhejne ke liye · Shift+Enter nayi line · 🎤 Mic se awaaz se baat karein';
    }
  },

  updateUI() {
    if (!this.currentConvId && this.conversations.length > 0) {
      this.currentConvId = this.conversations[0].id;
      this.renderMessages();
    }
  },

  showWelcome(show) {
    document.getElementById('welcomeScreen').style.display = show ? 'flex' : 'none';
  },

  clearMessages() {
    document.getElementById('messages').innerHTML = '';
  },

  renderHistory() {
    const container = document.getElementById('chatHistory');
    container.innerHTML = this.conversations.map(c => `
      <button class="history-item ${c.id === this.currentConvId ? 'active' : ''}"
              data-id="${c.id}">${this.escapeHtml(c.title)}</button>
    `).join('');

    container.querySelectorAll('.history-item').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentConvId = btn.dataset.id;
        this.renderHistory();
        this.renderMessages();
        document.getElementById('sidebar').classList.remove('open');
      });
    });
  },

  renderMessages() {
    const conv = this.getCurrentConv();
    if (!conv || conv.messages.length === 0) {
      this.clearMessages();
      this.showWelcome(true);
      return;
    }

    this.showWelcome(false);
    this.clearMessages();
    conv.messages.forEach(msg => this.appendMessageDOM(msg, false));
    this.scrollToBottom();
  },

  appendMessageDOM(msg, animate = true) {
    const container = document.getElementById('messages');
    const isUrdu = /[\u0600-\u06FF]/.test(msg.content);
    const isUser = msg.role === 'user';

    const div = document.createElement('div');
    div.className = `message ${isUser ? 'user' : 'ai'}`;
    if (animate) div.style.animation = 'fadeIn 0.3s ease';

    let imageHtml = '';
    if (msg.imageUrl) {
      imageHtml = `<div class="message-image"><img src="${msg.imageUrl}" alt="Generated image" loading="lazy"></div>`;
    }

    div.innerHTML = `
      <div class="message-avatar">${isUser ? 'You' : '✦'}</div>
      <div class="message-body">
        <div class="message-role">${isUser ? 'Aap / You' : 'AI Assistant'}</div>
        <div class="message-content ${isUrdu ? 'urdu' : ''}">${isUser ? this.escapeHtml(msg.content) : this.renderMarkdown(msg.content)}</div>
        ${imageHtml}
        ${!isUser ? `<div class="message-actions">
          <button class="msg-action-btn" onclick="App.speak('${this.escapeAttr(msg.content.slice(0, 200))}')">🔊 Suno</button>
          <button class="msg-action-btn" onclick="App.copyText('${this.escapeAttr(msg.content.slice(0, 500))}')">📋 Copy</button>
        </div>` : ''}
      </div>
    `;

    container.appendChild(div);
  },

  showTyping() {
    const container = document.getElementById('messages');
    const div = document.createElement('div');
    div.className = 'message ai';
    div.id = 'typingMsg';
    div.innerHTML = `
      <div class="message-avatar">✦</div>
      <div class="message-body">
        <div class="message-role">AI Assistant</div>
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    `;
    container.appendChild(div);
    this.scrollToBottom();
  },

  hideTyping() {
    document.getElementById('typingMsg')?.remove();
  },

  async sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text || this.isLoading) return;

    if (!this.settings.apiKey) {
      this.showToast('Pehle Settings mein API Key daalein!', 'error');
      document.getElementById('settingsModal').hidden = false;
      return;
    }

    if (!this.currentConvId) this.newConversation();
    this.showWelcome(false);

    const userMsg = { role: 'user', content: text };
    const conv = this.getCurrentConv();
    conv.messages.push(userMsg);

    if (conv.messages.filter(m => m.role === 'user').length === 1) {
      conv.title = text.slice(0, 40) + (text.length > 40 ? '...' : '');
      this.renderHistory();
    }

    this.appendMessageDOM(userMsg);
    input.value = '';
    input.style.height = 'auto';
    document.getElementById('sendBtn').disabled = true;

    this.isLoading = true;
    this.showTyping();
    this.scrollToBottom();

    try {
      if (this.mode === 'image') {
        await this.generateImage(text, conv);
      } else {
        await this.sendChat(text, conv);
      }
    } catch (err) {
      this.hideTyping();
      this.appendMessageDOM({ role: 'ai', content: `❌ Error: ${err.message}` });
    }

    this.isLoading = false;
    document.getElementById('sendBtn').disabled = true;
    this.saveConversations();
    this.scrollToBottom();
  },

  async sendChat(text, conv) {
    const messages = [
      { role: 'system', content: this.systemPrompt },
      ...conv.messages.filter(m => !m.imageUrl).map(m => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.settings.apiKey}`,
      },
      body: JSON.stringify({
        model: this.settings.model,
        messages,
        max_tokens: 2000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `API error ${response.status}`);
    }

    const data = await response.json();
    const reply = data.choices[0].message.content;

    this.hideTyping();
    const aiMsg = { role: 'ai', content: reply };
    conv.messages.push(aiMsg);
    this.appendMessageDOM(aiMsg);
    this.speak(reply);
  },

  async generateImage(prompt, conv) {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.settings.apiKey}`,
      },
      body: JSON.stringify({
        model: this.settings.imageModel,
        prompt,
        n: 1,
        size: this.settings.imageModel === 'dall-e-3' ? '1024x1024' : '512x512',
        ...(this.settings.imageModel === 'dall-e-3' ? { quality: 'standard' } : {}),
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Image API error ${response.status}`);
    }

    const data = await response.json();
    const imageUrl = data.data[0].url;

    this.hideTyping();
    const aiMsg = {
      role: 'ai',
      content: `🎨 Aap ki tasveer tayyar hai! / Your image is ready!\n\n**Prompt:** ${prompt}`,
      imageUrl,
    };
    conv.messages.push(aiMsg);
    this.appendMessageDOM(aiMsg);
  },

  renderMarkdown(text) {
    return text
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/```(\w*)\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^### (.+)$/gm, '<strong>$1</strong>')
      .replace(/^## (.+)$/gm, '<strong>$1</strong>')
      .replace(/^# (.+)$/gm, '<strong>$1</strong>')
      .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^(.+)$/s, '<p>$1</p>')
      .replace(/<p><\/p>/g, '');
  },

  autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  },

  scrollToBottom() {
    const c = document.getElementById('chatContainer');
    c.scrollTop = c.scrollHeight;
  },

  showToast(msg, type = '') {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
  },

  copyText(text) {
    navigator.clipboard.writeText(text).then(() => {
      this.showToast('Copied! / Copy ho gaya!', 'success');
    });
  },

  escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  },

  escapeAttr(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\n/g, ' ');
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
