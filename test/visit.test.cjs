const { test } = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/visit.js');

const originalFetch = global.fetch;
const originalEnv = { ...process.env };
const request = (changes = {}) => ({
  method: 'POST',
  headers: {
    origin: 'https://new-year-ten-chi.vercel.app',
    'sec-fetch-site': 'same-origin',
    'content-type': 'application/json',
    'x-vercel-forwarded-for': '192.0.2.1'
  },
  body: { visitId: 'f0f0f0f0-1111-4222-8333-123456789012' },
  ...changes
});

async function invoke(req) {
  const res = {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    end() { return this; }
  };
  await handler(req, res);
  return res;
}

test('visit email handler', async (t) => {
  let sent = [];
  const configure = () => {
    process.env.VERCEL_ENV = 'production';
    process.env.RESEND_API_KEY = 'test-key';
    process.env.VISIT_ALERT_TO = 'owner@example.com';
    delete process.env.VISIT_ALERT_ORIGIN;
    delete process.env.VISIT_ALERT_FROM;
    sent = [];
    global.fetch = async (url, options) => {
      sent.push({ url, options });
      return { ok: true, status: 200 };
    };
  };

  try {
    await t.test('missing configuration disables delivery', async () => {
      configure();
      delete process.env.RESEND_API_KEY;
      assert.equal((await invoke(request())).code, 204);
      assert.equal(sent.length, 0);
    });
    await t.test('preview deployments cannot send mail', async () => {
      configure();
      process.env.VERCEL_ENV = 'preview';
      assert.equal((await invoke(request())).code, 204);
      assert.equal(sent.length, 0);
    });
    await t.test('rejects GET and cross-origin requests', async () => {
      configure();
      const get = await invoke(request({ method: 'GET' }));
      assert.equal(get.code, 405);
      assert.equal(get.headers.Allow, 'POST');
      assert.equal((await invoke(request({
        headers: { ...request().headers, origin: 'https://example.com' }
      }))).code, 403);
      assert.equal(sent.length, 0);
    });
    await t.test('validates the body and content type', async () => {
      configure();
      assert.equal((await invoke(request({ body: 'bad-json' }))).code, 400);
      assert.equal((await invoke(request({ body: { visitId: 'invalid' } }))).code, 400);
      assert.equal((await invoke(request({
        headers: { ...request().headers, 'content-type': 'text/plain' }
      }))).code, 415);
      assert.equal(sent.length, 0);
    });
    await t.test('sends only to the configured recipient and deduplicates the network', async () => {
      configure();
      assert.equal((await invoke(request({
        body: { ...request().body, to: 'intruder@example.com' }
      }))).code, 202);
      assert.equal((await invoke(request())).code, 202);
      assert.equal(sent[0].url, 'https://api.resend.com/emails');
      const mail = JSON.parse(sent[0].options.body);
      assert.deepEqual(mail.to, ['owner@example.com']);
      assert.ok(!sent[0].options.body.includes('192.0.2.1'));
      assert.equal(sent[0].options.headers['Idempotency-Key'],
        sent[1].options.headers['Idempotency-Key']);
      assert.ok(!sent[0].options.headers['Idempotency-Key'].includes('192.0.2.1'));
    });
    await t.test('provider rejection is reported as failure', async () => {
      configure();
      global.fetch = async () => ({ ok: false, status: 403 });
      assert.equal((await invoke(request())).code, 502);
    });
    await t.test('network failure is reported as failure', async () => {
      configure();
      global.fetch = async () => { throw new Error('offline'); };
      assert.equal((await invoke(request())).code, 503);
    });
  } finally {
    global.fetch = originalFetch;
    for (const name of Object.keys(process.env)) {
      if (!(name in originalEnv)) delete process.env[name];
    }
    Object.assign(process.env, originalEnv);
  }
});
