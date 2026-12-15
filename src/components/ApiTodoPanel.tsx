/**
 * ApiTodoPanel —— W15 API 驱动的演示面板（挂到 TodoPage，不动原 TodoApp）
 *
 * 三块独立区域，对应课件 S23：统计区（useStats）与任务区（useApiTodos）
 * 各自管自己的 loading/error/data，stats 失败不影响 todos 列表。
 * 错误注入按钮映射到 Mock API 的 ?fail=，用来在真实浏览器里验证错误界面。
 */
import { useState, type FormEvent } from 'react';
import type { FetchOptions } from '../api/todos';
import { useApiTodos } from '../hooks/useApiTodos';
import { useStats } from '../hooks/useStats';
import { useTheme } from '../ThemeContext';

const FAIL_MODES: { value: FetchOptions['fail']; label: string }[] = [
  { value: undefined, label: '正常' },
  { value: 'http500', label: '模拟 500' },
  { value: 'http404', label: '模拟 404' },
  { value: 'parse', label: '模拟坏 JSON' },
];

export function ApiTodoPanel() {
  const { theme } = useTheme();
  const [fail, setFail] = useState<FetchOptions['fail']>(undefined);
  const [draft, setDraft] = useState('');
  const todos = useApiTodos(fail);
  const stats = useStats(fail);

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (text === '') return;
    setDraft('');
    void todos.add(text);
  }

  return (
    <section className={`api-panel theme-${theme}`} data-theme={theme} data-api-panel>
      <header className="api-panel__head">
        <div>
          <p className="page__eyebrow">TODO V5.0 · MOCK API</p>
          <h2>API 驱动的待办（GET / POST / PUT / DELETE）</h2>
        </div>
        <div className="api-panel__fail" aria-label="错误注入">
          {FAIL_MODES.map((mode) => (
            <button
              key={mode.label}
              type="button"
              className={fail === mode.value ? 'filter-btn is-active' : 'filter-btn'}
              data-fail={mode.label}
              onClick={() => setFail(mode.value)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </header>

      <div className="api-panel__grid">
        <div className="api-panel__stats" data-api-stats>
          <h3>统计区 · /api/stats（独立 Hook）</h3>
          {stats.loading ? (
            <p data-stats-loading>加载中…</p>
          ) : stats.error !== null ? (
            <div className="api-panel__error" data-stats-error>
              <p>统计加载失败：{stats.error}</p>
              <button type="button" onClick={stats.retry}>
                重试
              </button>
            </div>
          ) : (
            <p data-stats-ok>
              总计 {stats.stats?.total ?? 0} 条 / 进行中 {stats.stats?.active ?? 0} / 已完成{' '}
              {stats.stats?.done ?? 0}
            </p>
          )}
        </div>

        <div className="api-panel__list" data-api-list>
          <h3>任务区 · /api/todos（独立 Hook）</h3>
          <form className="api-panel__form" onSubmit={handleAdd}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="输入新任务（POST）"
              aria-label="API 新增任务"
              data-api-input
            />
            <button type="submit" disabled={todos.submitting} data-api-add>
              {todos.submitting ? '提交中…' : '添加'}
            </button>
          </form>

          {todos.loading ? (
            <p data-api-loading>加载中…</p>
          ) : todos.error !== null ? (
            <div className="api-panel__error" data-api-error>
              <p>列表加载失败：{todos.error}</p>
              <button type="button" onClick={todos.retry} data-api-retry>
                重试
              </button>
            </div>
          ) : (
            <ul className="api-panel__items">
              {todos.todos.map((todo) => (
                <li key={todo.id} data-api-id={todo.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      onChange={(event) => void todos.toggle(todo.id, event.target.checked)}
                    />
                    <span>{todo.text}</span>
                  </label>
                  <button type="button" onClick={() => void todos.remove(todo.id)}>
                    删除
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
