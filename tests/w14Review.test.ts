/**
 * w14Review.test.ts —— W14 架构审查：把「AI 初版缺陷 → 修复」做成可重复断言
 *
 * 不是肉眼看代码说「应该没问题」，而是把课件 S8/S13/S14/S15 的四条审查点写成测试：
 * ① AI 初版确实有缺陷（材料靶子，作为证据留档）；
 * ② 当前实现的缺陷必须已被修掉（初版提交时这几条转红，修复提交后转绿）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect } from 'vitest';

const read = (relativePath: string): string =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8');

const hookSource = () => read('src/hooks/useTodos.ts');

/** 剥掉块注释与行注释：审查的是「代码里有没有用 Date.now」，注释里提到不算 */
const codeOnly = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('AI 初版靶子：Date.now 造 id、操作函数无 useCallback（审查证据）', () => {
  const ai = read('materials/useTodos.aiDraft.ts');
  expect(ai).toContain('id: Date.now()');
  expect(ai).not.toContain('useCallback');
});

test('项目已有 createId：同一毫秒连续造 id 也不撞号', async () => {
  const { createId } = await import('../src/todo');
  const first = createId();
  const second = createId();
  expect(second).toBeGreaterThan(first);
  expect(Number.isSafeInteger(first)).toBe(true);
});

test('修复后 useTodos 用 createId 而非 Date.now', () => {
  const src = codeOnly(hookSource());
  expect(src).toContain('createId()');
  expect(src).not.toContain('Date.now()');
});

test('修复后三个操作函数用 useCallback 稳定引用（课件 S13）', () => {
  const src = hookSource();
  expect(src).toContain('useCallback');
  const callbacks = src.match(/useCallback\(/g) ?? [];
  expect(callbacks.length).toBeGreaterThanOrEqual(3);
});

test('修复后 TodoItem 用 memo 包一层（课件 S12）', () => {
  expect(read('src/components/TodoItem.tsx')).toContain('memo(');
});

test('修复后过滤结果用 useMemo 缓存（课件 S14）', () => {
  expect(read('src/components/TodoApp.tsx')).toContain('useMemo(');
});

test('两页分别调用 useTodos，各传不同初始任务，状态互不干扰', () => {
  expect(read('src/pages/TodoPage.tsx')).toContain('useTodos([');
  expect(read('src/pages/ArchivePage.tsx')).toContain('useTodos([');
  expect(read('src/pages/TodoPage.tsx')).toContain('任务A');
  expect(read('src/pages/ArchivePage.tsx')).toContain('任务B');
});

test('useTodos 纯内存：不引用 localStorage / persistence', () => {
  const src = hookSource();
  expect(src).not.toContain('localStorage');
  expect(src).not.toContain('persistence');
});
