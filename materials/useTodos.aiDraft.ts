/**
 * useTodos.aiDraft.ts —— W14 审查靶子：AI 按课件 S8 原文生成的初版快照
 *
 * 保留在 materials/ 作为对照证据，不参与构建（tsconfig include 只有 src/tests）。
 * 两个可验证缺陷：
 *   ① id: Date.now() —— 同一毫秒连加两条会撞号；项目已有 createId() 单调递增却没用。
 *   ② 三个操作每次渲染都新建函数 —— 引用不稳定，memo(TodoItem) 会被无意义打穿。
 */
import { useState } from 'react';
import type { Todo } from '../src/todo';

export function useTodos(initialTodos: Todo[]) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);

  const addTodo = (text: string) =>
    setTodos((prev) => [...prev, { id: Date.now(), text, completed: false }]);

  const toggleTodo = (id: number) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const removeTodo = (id: number) => setTodos((prev) => prev.filter((t) => t.id !== id));

  return { todos, addTodo, toggleTodo, removeTodo };
}
