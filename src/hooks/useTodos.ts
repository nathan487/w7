/**
 * useTodos —— W14 任务 1：自定义 Hook 封装增删改（AI 初版）
 *
 * 课件 S8 给的骨架：useState + 三个函数式更新操作，纯内存 State，不碰持久化。
 * 本文件保留 AI 按课件原文生成的初版：id 用 Date.now()，操作函数直接内联。
 * 审查后发现的缺陷（同毫秒撞号 / 引用不稳定）在 materials 靶子和 W14 审查测试里留证，
 * 修复见后续 fix 提交。
 */
import { useState } from 'react';
import type { Todo } from '../todo';

export interface UseTodosResult {
  todos: Todo[];
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
}

/** 每次调用建立自己的 State：逻辑复用不自动共享数据（课件 S7/S10） */
export function useTodos(initialTodos: Todo[]): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);

  const addTodo = (text: string) =>
    setTodos((prev) => [...prev, { id: Date.now(), text, completed: false }]);

  const toggleTodo = (id: number) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const removeTodo = (id: number) => setTodos((prev) => prev.filter((t) => t.id !== id));

  return { todos, addTodo, toggleTodo, removeTodo };
}
