#!/usr/bin/env node
/**
 * w15-verify.mjs —— W15 浏览器验证：API 数据 / 错误界面 / 多请求独立 / 防重复 / CRUD
 *
 * 对应课件 S11（response.ok）、S23/S25（多请求独立）、S28（防重复提交）、
 * S31（SPA fallback）。用法：npm run verify:w15（自己拉起/关闭 dev server）
 * dev server 内嵌 Mock API，浏览器只请求同源 /api。
 * 输出：.workbuddy/screenshots/W15/ 下 PNG + w15-verify.txt
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const OUT = resolve(ROOT, '.workbuddy/screenshots/W15');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://127.0.0.1:5173/';

mkdirSync(OUT, { recursive: true });

const lines = [];
const failures = [];
const say = (text) => {
  lines.push(text);
  console.log(text);
};
const check = (ok, label, detail) => {
  say(`${ok ? '✓' : '×'} ${label}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures.push(label);
};
const settle = (ms = 350) => new Promise((done) => setTimeout(done, ms));

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(BASE)).ok) return true;
    } catch {
      // dev server 尚未就绪
    }
    await new Promise((done) => setTimeout(done, 300));
  }
  return false;
}

const apiRows = (page) =>
  page.$$eval('[data-api-list] li span', (nodes) => nodes.map((node) => node.textContent ?? ''));

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173'],
  { cwd: ROOT, stdio: 'ignore' },
);

let browser;
try {
  if (!(await waitForServer())) throw new Error('dev server 启动超时');

  // API 层独立探测（同源 /api）
  const raw = await fetch(BASE + 'api/todos');
  const apiData = await raw.json();
  check(raw.ok && Array.isArray(apiData) && apiData.length > 0, '① GET /api/todos 返回非空数组', `${apiData.length} 条`);

  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1200 });

  await page.goto(BASE + 'todos', { waitUntil: 'networkidle0' });
  await settle();

  const rows = await apiRows(page);
  check(rows.some((text) => text.includes('来自 API')), '② 列表数据来自 API 而非本地假数据', JSON.stringify(rows));
  const statsText = await page.$eval('[data-stats-ok]', (node) => node.textContent ?? '').catch(() => '');
  check(statsText.includes('总计'), '③ 统计区来自 /api/stats', statsText.trim());
  await page.screenshot({ path: resolve(OUT, 'w15_01_api_loaded.png') });

  // POST：连续点两次添加，只创建一条（submitting + disabled）
  await page.type('[data-api-input]', '浏览器验证-防重复');
  const addBtn = '[data-api-add]';
  await page.evaluate((selector) => {
    const button = document.querySelector(selector);
    button.click();
    button.click();
  }, addBtn);
  await settle(500);
  const afterAdd = await apiRows(page);
  const dupCount = afterAdd.filter((text) => text.includes('浏览器验证-防重复')).length;
  check(dupCount === 1, '④ 连续两次添加只创建一条（防重复提交）', `匹配 ${dupCount} 条`);
  await page.screenshot({ path: resolve(OUT, 'w15_02_crud_add.png') });

  // 模拟 500：列表区显示明确错误，而不是空白
  await page.click('[data-fail="模拟 500"]');
  await settle();
  const apiError = await page.$eval('[data-api-error]', (node) => node.textContent ?? '').catch(() => '');
  const statsErr = await page.$eval('[data-stats-error]', (node) => node.textContent ?? '').catch(() => '');
  check(apiError.includes('http'), '⑤ 500 时列表区给出明确错误提示（非空白）', apiError.trim());
  check(statsErr.includes('http'), '⑥ stats 同样失败但独立提示（两个 Hook 各自报错）', statsErr.trim());
  await page.screenshot({ path: resolve(OUT, 'w15_03_error_500.png') });

  // 坏 JSON：解析错误单独归类
  await page.click('[data-fail="模拟坏 JSON"]');
  await settle();
  const parseError = await page.$eval('[data-api-error]', (node) => node.textContent ?? '').catch(() => '');
  check(parseError.includes('parse'), '⑦ 坏 JSON 归类为 parse 错误', parseError.trim());

  // 恢复：错误注入切回正常，列表恢复且仍含 POST 新增项
  await page.click('[data-fail="正常"]');
  await settle();
  const recovered = await apiRows(page);
  check(
    recovered.some((text) => text.includes('浏览器验证-防重复')),
    '⑧ 恢复正常后列表重新拉取（含 POST 写入的数据）',
    `${recovered.length} 条`,
  );

  // SPA History Fallback：直接访问 /todos 仍是应用（前面已验证），访问不存在的接口返回 404
  const missing = await fetch(BASE + 'api/nope');
  check(missing.status === 404, '⑨ 不存在的 API 返回 404', `status=${missing.status}`);

  say('');
  say(`结果：${failures.length === 0 ? '全部通过' : `${failures.length} 项失败`}`);
} catch (error) {
  say('× 验证脚本异常：' + (error instanceof Error ? error.message : String(error)));
  failures.push('脚本异常');
} finally {
  if (browser) await browser.close();
  server.kill();
  writeFileSync(resolve(OUT, 'w15-verify.txt'), lines.join('\n') + '\n', 'utf8');
  console.log('已写出 ' + resolve(OUT, 'w15-verify.txt'));
  if (failures.length > 0) process.exitCode = 1;
}
