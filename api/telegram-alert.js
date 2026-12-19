// api/telegram-alert.js
// Vercel Serverless Function — receives POST from the browser and relays to Telegram.
// Secrets come ONLY from environment variables (never exposed to the client).

const TELEGRAM_API = 'https://api.telegram.org';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

  if (!BOT_TOKEN || !CHAT_ID) {
    console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID env vars');
    return res.status(500).json({ ok: false, error: 'Server misconfigured' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const message = body && body.message ? String(body.message) : '';

    if (!message) {
      return res.status(400).json({ ok: false, error: 'Empty message' });
    }

    const safeMessage = message.length > 4000 ? message.slice(0, 4000) + '…' : message;

    const telegramRes = await fetch(`${TELEGRAM_API}/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: safeMessage,
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      })
    });

    const data = await telegramRes.json();

    if (!data.ok) {
      console.error('Telegram API error:', data);
      return res.status(502).json({ ok: false, error: 'Telegram rejected message', detail: data.description });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('telegram-alert handler error:', err);
    return res.status(500).json({ ok: false, error: 'Internal error' });
  }
};
