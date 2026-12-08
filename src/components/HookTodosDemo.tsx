/**
 * HookTodosDemo —— W14 任务 1：useTodos 的最小演示 UI（本周新增）
 *
 * 不碰已有五个组件，也不接管 TodoApp 的持久化 State：
 * 只把 useTodos 返回的纯内存状态渲染成「输入 + 添加 + 列表 + 增删切换」，
 * 让两个页面能各自调用同一个 Hook、肉眼验证状态互不干扰（课件 S9）。
 */
import { useState, type FormEvent } from 'react';
import type { UseTodosResult } from '../hooks/useTodos';
import { useTheme } from '../ThemeContext';

export interface HookTodosDemoProps {
  /** 页面标识，用于浏览器验证脚本定位 data-hook 属性 */
  label: string;
  hook: UseTodosResult;
}

export function HookTodosDemo({ label, hook }: HookTodosDemoProps) {
  const [draft, setDraft] = useState('');
  const { theme } = useTheme();
  const { todos, addTodo, toggleTodo, removeTodo } = hook;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.trim() === '') return;
    addTodo(draft.trim());
    setDraft('');
  }

  return (
    <section className={`hook-demo theme-${theme}`} data-theme={theme} data-hook={label}>
      <h2 className="hook-demo__title">{label} · useTodos 独立演示</h2>
      <p className="hook-demo__hint">纯内存 State，不写 localStorage；刷新页面即回到初始值。</p>
      <form className="hook-demo__form" onSubmit={handleSubmit}>
        <input
          className="hook-demo__input"
          data-hook-input={label}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="输入新任务"
          aria-label={`${label}新增任务`}
        />
        <button className="hook-demo__add" type="submit" data-hook-add={label}>
          添加
        </button>
      </form>
      <ul className="hook-demo__list" data-hook-list={label}>
        {todos.map((todo) => (
          <li className="hook-demo__item" key={todo.id} data-hook-id={todo.id}>
            <span className={todo.completed ? 'hook-demo__done' : ''}>{todo.text}</span>
            <button type="button" onClick={() => toggleTodo(todo.id)}>
              完成
            </button>
            <button type="button" onClick={() => removeTodo(todo.id)}>
              删除
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
