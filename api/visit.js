'use strict';

const { createHmac } = require('node:crypto');
const siteOrigin = 'https://new-year-ten-chi.vercel.app';

module.exports = async function visit(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }

  const key = process.env.RESEND_API_KEY?.trim();
  const to = process.env.VISIT_ALERT_TO?.trim();
  // The preview and an unconfigured deployment never send messages.
  if (process.env.VERCEL_ENV !== 'production' || !key || !to) {
    return res.status(204).end();
  }

  const origin = process.env.VISIT_ALERT_ORIGIN || siteOrigin;
  if (req.headers.origin !== origin ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
    return res.status(403).end();
  }
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return res.status(415).end();
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).end();
  }
  if (!body || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.visitId)) {
    return res.status(400).end();
  }

  // Share a five-minute cooldown across Vercel instances through Resend's
  // idempotency store. Hash the network address so it is never sent in the mail
  // or to the mail provider. A shared network may receive just one alert.
  const ip = String(req.headers['x-vercel-forwarded-for'] ||
    req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const visitor = ip ? createHmac('sha256', key).update(ip).digest('hex') : body.visitId;
  const window = Math.floor(Date.now() / 300000);
  const payload = {
    from: process.env.VISIT_ALERT_FROM || 'New Year Alerts <onboarding@resend.dev>',
    to: [to],
    subject: 'Aapka New Year link open hua',
    text: [
      'Aapki New Year website ek browser mein kholi gayi hai.',
      '',
      'Link: ' + origin + '/',
      '',
      'Yeh anonymous visit alert hai. Visitor ka naam ya pehchaan is mein shamil nahi hai.'
    ].join('\n')
  };

  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'User-Agent': 'New-Year-Garden/1.0',
        'Idempotency-Key': 'new-year-open-' + visitor + '-' + window
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    });
    if (!sent.ok) {
      console.error('Visit alert provider returned HTTP', sent.status);
      return res.status(502).end();
    }
    return res.status(202).end();
  } catch {
    console.error('Visit alert provider could not be reached');
    return res.status(503).end();
  }
};
