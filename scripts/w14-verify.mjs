#!/usr/bin/env node
/**
 * w14-verify.mjs —— W14 浏览器验证：Hook 状态独立 + memo 优化前后渲染日志
 *
 * 对应课件 S9（两页调用各自独立 State）、S11（输入文字观察重渲染）、
 * S21（功能/性能/类型三维验证）与模板任务 3 的动手验证。
 * 用法：npm run verify:w14（自己拉起/关闭 dev server）
 * 输出：.workbuddy/screenshots/W14/ 下 PNG + w14-verify.txt
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const OUT = resolve(ROOT, '.workbuddy/screenshots/W14');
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
const settle = () => new Promise((done) => setTimeout(done, 300));

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(BASE)).ok) return true;
    } catch {
      // dev server 未就绪
    }
    await new Promise((done) => setTimeout(done, 300));
  }
  return false;
}

const hookRows = (page, label) =>
  page.$$eval(`[data-hook-list="${label}"] .hook-demo__item span:first-child`, (nodes) =>
    nodes.map((node) => node.textContent ?? ''),
  );

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173'],
  { cwd: ROOT, stdio: 'ignore' },
);

let browser;
try {
  if (!(await waitForServer())) throw new Error('dev server 启动超时');
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1100 });

  let renderCount = 0;
  page.on('console', (message) => {
    if (message.text().includes('TodoItem rendered')) renderCount += 1;
  });

  // ① TodoPage：Hook 演示区初始只有任务 A
  await page.goto(BASE + 'todos', { waitUntil: 'networkidle0' });
  await settle();
  check((await hookRows(page, 'TodoPage')).includes('任务A'), '① TodoPage 初始有任务A');
  await page.screenshot({ path: resolve(OUT, 'w14_01_todopage.png') });

  // ② 在 TodoPage 的 Hook 演示区加「任务A-新增」
  await page.type('[data-hook-input="TodoPage"]', '任务A-新增');
  await page.click('[data-hook-add="TodoPage"]');
  await settle();
  const todoRows = await hookRows(page, 'TodoPage');
  check(todoRows.includes('任务A-新增'), '② TodoPage 添加任务A-新增', JSON.stringify(todoRows));

  // ③ 切到 ArchivePage：任务 A 系列都不出现，初始只有任务 B
  await page.click('.site-nav__link[href="/archive"]');
  await settle();
  const archiveRows = await hookRows(page, 'ArchivePage');
  check(
    archiveRows.includes('任务B') && !archiveRows.some((text) => text.includes('任务A')),
    '③ ArchivePage 不出现 TodoPage 的任务A（状态独立）',
    JSON.stringify(archiveRows),
  );

  // ④ ArchivePage 加「任务B-新增」
  await page.type('[data-hook-input="ArchivePage"]', '任务B-新增');
  await page.click('[data-hook-add="ArchivePage"]');
  await settle();
  const archiveAfter = await hookRows(page, 'ArchivePage');
  check(
    archiveAfter.includes('任务B-新增'),
    '④ ArchivePage 添加任务B-新增',
    JSON.stringify(archiveAfter),
  );
  await page.screenshot({ path: resolve(OUT, 'w14_02_archivepage.png') });

  // ⑤ 返回 TodoPage：任务 B 系列都不出现。
  //    纯内存 State 随组件卸载而重置，所以「任务A-新增」也回到初始的「任务A」——
  //    这正说明 Hook 不持久化、不跨页共享（课件 S7/S9 的观察结论）。
  await page.click('.site-nav__link[href="/todos"]');
  await settle();
  const backRows = await hookRows(page, 'TodoPage');
  check(
    backRows.includes('任务A') && !backRows.some((text) => text.includes('任务B')),
    '⑤ 返回 TodoPage 不出现 ArchivePage 的任务B，且纯内存 State 重置回初始值',
    JSON.stringify(backRows),
  );

  // ⑥ 重渲染观察：先确保列表里真的有 TodoItem（空列表的 0 行日志是假绿）
  await page.type('#todo-input', '重渲染观察项');
  await page.click('form.todo-app__controls button[type=submit]');
  await settle();
  const itemCount = await page.$$eval('.todo-list .todo-item', (nodes) => nodes.length);
  check(itemCount > 0, '⑥ 列表已有 TodoItem（避免空列表假绿）', `${itemCount} 行`);

  // 搜索框连续打字：输入能匹配现有任务的关键字，保证打字全程 TodoItem 都在列表里
  // （若输入不匹配的关键字把列表筛空，0 行日志是假证据）。
  renderCount = 0;
  await page.click('#todo-search', { clickCount: 3 });
  await page.type('#todo-search', '重渲染', { delay: 30 });
  await settle();
  const rendersAfterTyping = renderCount;
  check(
    rendersAfterTyping === 0,
    '⑦ 搜索框打字未触发 TodoItem 重渲染（memo 生效）',
    `渲染日志 ${rendersAfterTyping} 行`,
  );

  // ⑧ 数据真变化时 TodoItem 仍会渲染（证明 memo 不是把功能改坏）
  renderCount = 0;
  await page.click('#todo-search', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.type('#todo-input', '性能验证-新任务');
  await page.click('form.todo-app__controls button[type=submit]');
  await settle();
  const rendersAfterAdd = renderCount;
  check(
    rendersAfterAdd > 0,
    '⑧ 新增任务后 TodoItem 正常重渲染（功能未坏）',
    `渲染日志 ${rendersAfterAdd} 行`,
  );
  await page.screenshot({ path: resolve(OUT, 'w14_03_optimized.png') });

  // ⑨ 原有页面与持久化仍在
  const storage = await page.evaluate(() => localStorage.getItem('todo-v2-items'));
  check(
    storage !== null && storage.includes('性能验证-新任务'),
    '⑨ 原有 TodoApp 持久化正常',
    storage?.slice(0, 80),
  );

  say('');
  say(`结果：${failures.length === 0 ? '全部通过' : `${failures.length} 项失败`}`);
} catch (error) {
  say('× 验证脚本异常：' + (error instanceof Error ? error.message : String(error)));
  failures.push('脚本异常');
} finally {
  if (browser) await browser.close();
  server.kill();
  writeFileSync(resolve(OUT, 'w14-verify.txt'), lines.join('\n') + '\n', 'utf8');
  console.log('已写出 ' + resolve(OUT, 'w14-verify.txt'));
  if (failures.length > 0) process.exitCode = 1;
}
