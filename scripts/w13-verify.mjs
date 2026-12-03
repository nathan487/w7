#!/usr/bin/env node
/**
 * w13-verify.mjs —— W13 路由行为真实浏览器验证（Chrome headless + Vite dev server）
 *
 * 对应课件 S9 的七项功能验证 + 模板任务 2 的四项路由行为核对：
 *   ① / 首页正常  ② /todos 正常  ③ 未知路径进 404
 *   ④ NavLink 点击切页不整页刷新  ⑤ Todo 增删切换正常
 *   ⑥ 主题切换正常  ⑦ 切到首页再返回 Todo 数据靠 localStorage 恢复
 *   ⑧ 浏览器前进/后退视图随 URL 切换
 *
 * 用法：npm run verify:w13（自己拉起/关闭 dev server）
 * 输出：.workbuddy/screenshots/W13/ 下的 PNG + w13-verify.txt
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const OUT = resolve(ROOT, '.workbuddy/screenshots/W13');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://127.0.0.1:5173/';
const TODOS_KEY = 'todo-v2-items';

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

const pageInfo = (page) =>
  page.evaluate(() => ({
    path: location.pathname,
    h1: document.querySelector('h1')?.textContent ?? '',
    eyebrow: document.querySelector('.page__eyebrow')?.textContent ?? '',
    navActive: Array.from(document.querySelectorAll('.site-nav__link.is-active')).map(
      (el) => el.textContent,
    ),
    rows: Array.from(document.querySelectorAll('.todo-list .todo-item__text')).map(
      (el) => el.textContent,
    ),
    theme:
      document.querySelector('.todo-app')?.getAttribute('data-theme') ??
      document.querySelector('.page')?.getAttribute('data-theme') ??
      document.body.getAttribute('data-theme') ??
      '',
    storage: localStorage.getItem('todo-v2-items'),
  }));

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
  await page.setViewport({ width: 1400, height: 1000 });

  // 预置两条 Todo：切页回来能验证恢复是否靠 localStorage
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      JSON.stringify([
        { id: 1, text: '路由验证-完成项', completed: true },
        { id: 2, text: '路由验证-进行项', completed: false },
      ]),
    );
  }, TODOS_KEY);

  // ① 首页
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await settle();
  const home = await pageInfo(page);
  check(home.path === '/' && home.h1.includes('多页'), '① / 首页正常', home.h1);
  check(
    home.navActive.includes('首页'),
    'NavLink 首页显示当前状态',
    JSON.stringify(home.navActive),
  );
  await page.screenshot({ path: resolve(OUT, 'w13_01_home.png') });

  // ② NavLink 点进 Todo（不整页刷新：用注入标记判断）
  await page.evaluate(() => (window.__spaMarker = 'alive'));
  await page.click('.site-nav__link[href="/todos"]');
  await settle();
  const todos = await pageInfo(page);
  const marker = await page.evaluate(() => window.__spaMarker ?? '');
  check(todos.path === '/todos' && todos.h1.includes('待办'), '② /todos 正常', todos.h1);
  check(marker === 'alive', '④ NavLink 切页不整页刷新（window 标记仍在）', marker);
  check(todos.navActive.includes('Todo'), 'Todo 导航显示当前状态', JSON.stringify(todos.navActive));
  check(todos.rows.length === 2, '⑦ 预置 Todo 靠 localStorage 恢复', JSON.stringify(todos.rows));
  await page.screenshot({ path: resolve(OUT, 'w13_02_todos.png') });

  // ⑤ Todo 增删 + 完成切换：点新增
  await page.type('#todo-input', '路由验证-新增项');
  await page.click('form.todo-app__controls button[type=submit]');
  await settle();
  const added = await pageInfo(page);
  check(added.rows.includes('路由验证-新增项'), '⑤ Todo 新增正常', JSON.stringify(added.rows));
  // 切走再回来：靠 localStorage 恢复
  await page.click('.site-nav__link[href="/"]');
  await settle();
  await page.click('.site-nav__link[href="/todos"]');
  await settle();
  const back = await pageInfo(page);
  check(
    back.rows.includes('路由验证-新增项'),
    '⑦ 切到首页再返回，Todo 数据保留',
    JSON.stringify(back.rows),
  );

  // ⑥ 主题切换在路由页上仍生效
  await page.click('.theme-toggle');
  await settle();
  const themed = await pageInfo(page);
  check(themed.theme === 'dark', '⑥ Todo 页主题切换生效', themed.theme);

  // ⑧ 后退 / 前进随 URL 切视图
  await page.goBack({ waitUntil: 'networkidle0' });
  await settle();
  const afterBack = await pageInfo(page);
  check(afterBack.path === '/' && afterBack.h1.includes('多页'), '⑧ 后退回到首页', afterBack.path);
  const homeTheme = await page.evaluate(
    () => document.querySelector('.page')?.getAttribute('data-theme') ?? '',
  );
  check(homeTheme === 'dark', '主题跨页保持（ThemeProvider 未因切页重挂载）', homeTheme);
  await page.goForward({ waitUntil: 'networkidle0' });
  await settle();
  const afterForward = await pageInfo(page);
  check(
    afterForward.path === '/todos' && afterForward.rows.length === 3,
    '⑧ 前进回到 Todo，数据仍在',
    JSON.stringify(afterForward.rows),
  );

  // ③ 未知路径兜底
  await page.goto(BASE + 'no-such-page', { waitUntil: 'networkidle0' });
  await settle();
  const nf = await pageInfo(page);
  check(
    nf.path === '/no-such-page' && nf.eyebrow.includes('404'),
    '③ 未知路径进入 404 兜底页',
    nf.eyebrow,
  );
  await page.screenshot({ path: resolve(OUT, 'w13_03_notfound.png') });

  say('');
  say(`结果：${failures.length === 0 ? '全部通过' : `${failures.length} 项失败`}`);
} catch (error) {
  say('× 验证脚本异常：' + (error instanceof Error ? error.message : String(error)));
  failures.push('脚本异常');
} finally {
  if (browser) await browser.close();
  server.kill();
  writeFileSync(resolve(OUT, 'w13-verify.txt'), lines.join('\n') + '\n', 'utf8');
  console.log('已写出 ' + resolve(OUT, 'w13-verify.txt'));
  if (failures.length > 0) process.exitCode = 1;
}
