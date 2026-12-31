'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const reply = require('./api/reply');
const args = process.argv.slice(2);
const option = (key, fallback) => {
  const i = args.indexOf(key);
  return i < 0 ? fallback : args[i + 1];
};
const root = path.resolve(option('--root', 'dist'));
const port = Number(option('--port', '8000'));
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.mp4':'video/mp4' };

async function main() {
  if (args.includes('--config-stdin')) {
    console.log('Ready for private local configuration on stdin (input is hidden).');
    const config = await new Promise((resolve, reject) => {
      let input = '';
      if (process.stdin.isTTY) process.stdin.setRawMode(true);
      process.stdin.setEncoding('utf8'); process.stdin.resume();
      const receive = chunk => {
        input += chunk;
        if (!/[\r\n]/.test(input)) return;
        process.stdin.off('data', receive);
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.stdin.pause();
        try { resolve(JSON.parse(input.trim())); } catch { reject(new Error('Invalid configuration')); }
      };
      process.stdin.on('data', receive);
    });
    for (const name of ['RESEND_API_KEY','VISIT_ALERT_TO','VISIT_ALERT_FROM','REPLY_ALLOWED_ORIGINS']) {
      if (typeof config[name] === 'string') process.env[name] = config[name];
    }
  }
  const server = http.createServer(async (req, res) => {
    res.status = code => { res.statusCode = code; return res; };
    res.json = body => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); return res; };
    let url;
    try { url = new URL(req.url, 'http://127.0.0.1'); }
    catch { return res.status(400).end(); }
    if (url.pathname === '/api/reply') {
      const chunks = []; let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) return res.status(413).end();
        chunks.push(chunk);
      }
      req.body = Buffer.concat(chunks).toString();
      if (req.method === 'POST' &&
          (!process.env.RESEND_API_KEY || !process.env.VISIT_ALERT_TO)) {
        // Exercise the deployed email service without copying secrets locally.
        try {
          const upstream = await fetch('https://new-year-ten-chi.vercel.app/api/reply', {
            method: 'POST',
            headers: {
              Origin: req.headers.origin || 'http://127.0.0.1:' + port,
              'Content-Type': req.headers['content-type'] || 'application/json'
            },
            body: req.body,
            signal: AbortSignal.timeout(16000)
          });
          const result = await upstream.json().catch(() => ({ error: 'delivery_failed' }));
          return res.status(upstream.status).json(result);
        } catch {
          return res.status(503).json({ error: 'delivery_failed' });
        }
      }
      return reply(req, res);
    }
    if (!['GET','HEAD'].includes(req.method)) return res.status(405).end();
    let file;
    try { file = path.resolve(root, '.' + decodeURIComponent(url.pathname)); }
    catch { return res.status(400).end(); }
    if (file !== root && !file.startsWith(root + path.sep)) return res.status(403).end();
    if (file === root) file = path.join(root, 'index.html');
    let stat;
    try { stat = await fs.promises.stat(file); } catch { return res.status(404).end(); }
    if (!stat.isFile()) return res.status(404).end();
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Accept-Ranges', 'bytes');
    let start = 0, end = stat.size - 1;
    if (req.headers.range) {
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if (!range || +range[1] >= stat.size) {
        res.setHeader('Content-Range', 'bytes */' + stat.size);
        return res.status(416).end();
      }
      start = +range[1]; end = Math.min(end, range[2] ? +range[2] : end);
      if (end < start) return res.status(416).end();
      res.statusCode = 206;
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + stat.size);
    }
    res.setHeader('Content-Length', end - start + 1);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
  });
  server.listen(port, '127.0.0.1', () => console.log('Local preview ready at http://127.0.0.1:' + port));
}
main().catch(() => { console.error('Local preview could not start.'); process.exitCode = 1; });
