const { test } = require('node:test');
const assert = require('node:assert/strict');
const reply = require('../api/reply');
const saved = { ...process.env };
const oldFetch = global.fetch;
const valid = {
  messageId: 'f0f0f0f0-1111-4222-8333-123456789012',
  message: 'This is a test message.', website: ''
};
function request(body = valid, origin = 'https://new-year-ten-chi.vercel.app') {
  return { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body };
}
async function invoke(req) {
  const res = {
    headers: {},
    setHeader(k,v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; }
  };
  await reply(req, res);
  return res;
}
test('reply mail delivery', async t => {
  const sent = [];
  process.env.RESEND_API_KEY = 'test-only';
  process.env.VISIT_ALERT_TO = 'owner@example.com';
  process.env.VERCEL_ENV = 'production';
  global.fetch = async (url, options) => {
    sent.push({url,options}); return {ok:true,status:200,json:async()=>({id:'email-test-id'})};
  };
  try {
    await t.test('rejects an unapproved origin', async () => {
      assert.equal((await invoke(request(valid,'https://example.com'))).code,403);
    });
    await t.test('supports offline and local preflight requests', async () => {
      for (const origin of ['null','http://127.0.0.1:8000']) {
        const req = request(valid,origin); req.method = 'OPTIONS';
        const res = await invoke(req);
        assert.equal(res.code,204);
        assert.equal(res.headers['Access-Control-Allow-Origin'],origin);
      }
    });
    await t.test('rejects empty, oversized and bot submissions', async () => {
      for (const body of [{...valid,message:' '},{...valid,message:'x'.repeat(6001)},{...valid,website:'spam'}]) {
        assert.equal((await invoke(request(body))).code,400);
      }
    });
    await t.test('sends the exact text to the configured recipient only', async () => {
      const res = await invoke(request({...valid,to:'wrong@example.com'}));
      assert.equal(res.code,202);
      assert.equal(res.body.delivered,true);
      const payload = JSON.parse(sent.at(-1).options.body);
      assert.deepEqual(payload.to,['owner@example.com']);
      assert.ok(payload.text.endsWith(valid.message));
      assert.equal(sent.at(-1).options.headers['Idempotency-Key'],'new-year-reply-'+valid.messageId);
    });
    await t.test('never confirms a failed email', async () => {
      global.fetch = async () => ({ok:false,status:403,json:async()=>({message:'rejected'})});
      const res = await invoke(request());
      assert.equal(res.code,502); assert.notEqual(res.body.delivered,true);
    });
    await t.test('unconfigured delivery is an explicit failure', async () => {
      delete process.env.RESEND_API_KEY;
      assert.equal((await invoke(request())).code,503);
    });
  } finally {
    global.fetch = oldFetch;
    for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
    Object.assign(process.env,saved);
  }
});
