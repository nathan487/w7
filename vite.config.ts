import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createMockApi } from './server/api.mjs';

/**
 * W15：dev server 直接内嵌 Mock API 中间件，和生产的 server/index.mjs 共用
 * server/api.mjs 的处理器 —— dev 与线上 /api 行为一致（同源，不需要 CORS）。
 * 生产构建后 dist 没有 Node 进程，改由 server/index.mjs 提供同样的路由 + SPA fallback。
 */
function mockApiPlugin(): Plugin {
  const api = createMockApi();
  return {
    name: 'w15-mock-api',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let body: unknown = null;
          if (raw !== '') {
            try {
              body = JSON.parse(raw);
            } catch {
              body = null;
            }
          }
          void api
            .handle({ method: req.method, path: url.pathname, params: url.searchParams, body })
            .then((out) => {
              if (out.status === 204) {
                res.statusCode = 204;
                res.end();
                return;
              }
              res.statusCode = out.status;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(out.body));
            });
        });
      });
    },
  };
}

/**
 * W11：JSX 交给 @vitejs/plugin-react（内部仍是 esbuild 转译 + 自动 jsx-runtime），
 * 同时带来 Fast Refresh。tsconfig 里的 "jsx": "react-jsx" 决定类型检查按新转换走，
 * 所以组件里不必再写 import React from 'react'。
 */
export default defineConfig({
  plugins: [react(), mockApiPlugin()],
  server: {
    port: 5173,
  },
});
