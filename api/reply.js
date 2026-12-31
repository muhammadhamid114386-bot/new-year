'use strict';

const allowedOrigin = origin => {
  const extra = (process.env.REPLY_ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
  if (['https://new-year-ten-chi.vercel.app', 'null', ...extra].includes(origin)) return true;
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch { return false; }
};

module.exports = async function reply(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');
  const origin = req.headers.origin;
  if (!allowedOrigin(origin)) return res.status(403).json({ error: 'origin_not_allowed' });
  res.setHeader('Access-Control-Allow-Origin', origin);
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const key = process.env.RESEND_API_KEY?.trim();
  const to = process.env.VISIT_ALERT_TO?.trim();
  if (!key || !to || process.env.VERCEL_ENV === 'preview') {
    return res.status(503).json({ error: 'mail_not_configured' });
  }
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return res.status(415).json({ error: 'json_required' });
  }
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'invalid_message' }); }
  if (body?.website) return res.status(400).json({ error: 'invalid_message' });
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const id = body?.messageId;
  if (message.length < 2 || message.length > 6000 ||
      typeof id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ error: 'invalid_message' });
  }
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'User-Agent': 'New-Year-Garden/1.0',
        'Idempotency-Key': 'new-year-reply-' + id
      },
      body: JSON.stringify({
        from: process.env.VISIT_ALERT_FROM || 'New Year Messages <onboarding@resend.dev>',
        to: [to],
        subject: 'Tumhare liye ek naya paighaam',
        text: 'Website par bheja gaya paighaam\n\n' + message
      }),
      signal: AbortSignal.timeout(10000)
    });
    const receipt = await sent.json().catch(() => null);
    if (!sent.ok || typeof receipt?.id !== 'string') {
      console.error('Reply email was not accepted, HTTP', sent.status);
      return res.status(502).json({ error: 'delivery_failed' });
    }
    return res.status(202).json({ delivered: true });
  } catch {
    console.error('Reply email service was unreachable');
    return res.status(503).json({ error: 'delivery_failed' });
  }
};
