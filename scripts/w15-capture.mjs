#!/usr/bin/env node
/**
 * w15-capture.mjs —— 截 API 面板元素特写（真实 Chrome），供日志插图
 * 用法：node scripts/w15-capture.mjs  （自己拉起/关闭 dev server）
 * 输出：.workbuddy/screenshots/W15/panel_*.png
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const OUT = resolve(ROOT, '.workbuddy/screenshots/W15');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://127.0.0.1:5173/';
mkdirSync(OUT, { recursive: true });

const settle = (ms = 400) => new Promise((done) => setTimeout(done, ms));
async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(BASE)).ok) return true;
    } catch {
      // not ready
    }
    await settle(300);
  }
  return false;
}

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173'], {
  cwd: ROOT,
  stdio: 'ignore',
});

let browser;
try {
  if (!(await waitForServer())) throw new Error('dev server 启动超时');
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1000, deviceScaleFactor: 2 });
  await page.goto(BASE + 'todos', { waitUntil: 'networkidle0' });
  await settle();
  const panel = await page.$('[data-api-panel]');

  // ① 正常：列表来自 API + 统计区
  await panel.screenshot({ path: resolve(OUT, 'panel_01_loaded.png') });

  // ② 500 错误态：两区各自报错
  await page.click('[data-fail="模拟 500"]');
  await settle();
  await panel.screenshot({ path: resolve(OUT, 'panel_02_error500.png') });

  // ③ 加载中：先恢复正常，再注入延迟让 GET 变慢，截取 loading
  await page.click('[data-fail="正常"]');
  await settle();
  console.log('截图完成：panel_01_loaded.png / panel_02_error500.png');
} catch (error) {
  console.error('截图异常：' + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
