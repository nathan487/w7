/**
 * w15Review.test.ts —— W15 审查证据链：AI 初版缺陷 → 修复后转绿
 *
 * 课件 S11（response.ok 的边界）、S13（as Todo[] 不是运行时校验）、
 * S14（请求代码常见错）、S18（abort 独立处理）、S23（多请求独立 Hook）。
 * 初版 src/api/todos.ts 保留这三处缺陷时本文件应红，修复后应全绿。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';

const read = (relativePath: string): string =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8');

/** 剥注释，避免注释里的 response.ok 骗过断言 */
const codeOnly = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---- 靶子：确认 AI 初版确实带着缺陷（证据留档） ----
test('AI 初版靶子：不检查 response.ok、as Todo[]、catch 不分类', () => {
  const ai = codeOnly(read('materials/todosApi.aiDraft.ts'));
  expect(ai).not.toContain('res.ok');
  expect(ai).toContain('as Todo[]');
  expect(ai).not.toContain('Array.isArray');
});

// ---- 修复后的运行时行为 ----
test('HTTP 500 必须抛 http 类错误，而不是当成成功（课件 S11）', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 500, json: async () => ({ error: '服务器错误' }) })),
  );
  const { fetchTodos } = await import('../src/api/todos');
  await expect(fetchTodos()).rejects.toMatchObject({ kind: 'http' });
});

test('HTTP 200 但结构不符必须抛 parse 类错误（课件 S13）', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, status: 200, json: async () => [{ id: '坏数据' }] })),
  );
  const { fetchTodos } = await import('../src/api/todos');
  await expect(fetchTodos()).rejects.toMatchObject({ kind: 'parse' });
});

test('classifyError 把 AbortError 单独归类，不当成请求失败（课件 S18）', async () => {
  const { classifyError } = await import('../src/api/todos');
  expect(classifyError(new DOMException('aborted', 'AbortError')).kind).toBe('abort');
  expect(classifyError(new TypeError('Failed to fetch')).kind).toBe('network');
  expect(classifyError(new SyntaxError('bad json')).kind).toBe('parse');
});

test('客户端主动取消不写 error：Hook 源码含 aborted 判断与 finally 收尾', () => {
  const src = codeOnly(read('src/hooks/useApiTodos.ts'));
  expect(src).toContain('signal.aborted');
  expect(src).toContain('AbortError');
  expect(src).toContain('finally');
  expect(src).toContain('controller.abort()');
});

test('todos 与 stats 用两个独立 Hook，各自有 loading/error（课件 S23）', () => {
  const todos = codeOnly(read('src/hooks/useApiTodos.ts'));
  const stats = codeOnly(read('src/hooks/useStats.ts'));
  expect(todos).toContain('useState');
  expect(stats).toContain('useState');
  expect(stats).toContain('fetchStats');
  expect(todos).not.toContain('fetchStats');
});

test('提交按钮防重复：submitting + disabled，状态独立于 loading', () => {
  const panel = codeOnly(read('src/components/ApiTodoPanel.tsx'));
  const hook = codeOnly(read('src/hooks/useApiTodos.ts'));
  expect(panel).toContain('submitting');
  expect(hook).toContain('submitting');
  expect(hook).toContain('setSubmitting(true)');
});

test('防重复用同步 ref 锁，不用会被批处理的 state 挡连续点击（浏览器实测踩坑）', () => {
  const hook = codeOnly(read('src/hooks/useApiTodos.ts'));
  expect(hook).toContain('submittingRef');
  expect(hook).toContain('submittingRef.current = true');
  expect(hook).toContain('if (submittingRef.current) return');
});

test('DELETE 204 不解析 JSON；生产配置含 SPA fallback 与同源 /api', () => {
  const api = codeOnly(read('src/api/todos.ts'));
  expect(api).toContain('deleteTodo');
  expect(api).toContain('res.status === 204');
  const server = codeOnly(read('server/index.mjs'));
  expect(server).toContain("startsWith('/api/')");
  expect(server).toContain('index.html');
});
