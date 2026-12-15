/**
 * server/index.mjs —— 生产单端口服务：静态资源 + Mock API + SPA History Fallback
 *
 * 对应课件 S31 / S32：
 *  - /            、/todos、/archive  → 回退到 index.html（前端路由接管）
 *  - /api/todos   → 转发到同进程的 Mock API（生产同源，不需要 CORS）
 *  - /assets/x.js → 返回真文件；/assets/missing.js → 404，绝不回退 HTML
 *
 * 用法：npm run build && npm start       PORT 可由部署平台注入
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMockApi } from './api.mjs';

const ROOT = fileURLToPath(new URL('../dist/', import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const api = createMockApi();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw === '') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (url.pathname.startsWith('/api/')) {
    try {
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method ?? '') ? await readBody(req) : null;
      const out = await api.handle({
        method: req.method,
        path: url.pathname.slice(4), // 去掉 /api 前缀
        params: url.searchParams,
        body,
      });
      if (out.status === 204) {
        res.writeHead(204);
        res.end();
        return;
      }
      const isRaw = out.raw === true;
      send(
        res,
        out.status,
        isRaw ? out.body : JSON.stringify(out.body),
        isRaw ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8',
      );
    } catch (err) {
      send(res, 500, JSON.stringify({ error: String(err) }), 'application/json; charset=utf-8');
    }
    return;
  }

  const clean = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(ROOT, clean === '/' ? 'index.html' : clean);
  try {
    const info = await stat(file);
    if (info.isFile()) {
      const data = await readFile(file);
      send(res, 200, data, MIME[extname(file)] ?? 'application/octet-stream');
      return;
    }
  } catch {
    // 落到下面的 404 / SPA 回退
  }

  if (url.pathname.startsWith('/assets/')) {
    send(res, 404, 'Not Found');
    return;
  }

  try {
    const html = await readFile(join(ROOT, 'index.html'));
    send(res, 200, html, MIME['.html']);
  } catch {
    send(res, 404, 'dist/index.html 不存在，请先执行 npm run build');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`V5.0 Mock API + SPA listening on http://localhost:${PORT}`);
});
