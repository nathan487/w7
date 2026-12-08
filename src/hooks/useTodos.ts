/**
 * useTodos —— W14 任务 1：自定义 Hook 封装增删改（审查后修复版）
 *
 * 课件 S8 骨架：useState + 三个函数式更新操作，纯内存 State，不碰持久化。
 * 相对 AI 初版（materials/useTodos.aiDraft.ts）修了两处：
 *   ① id 改用项目已有的 createId()，避免 Date.now() 同毫秒连加撞号；
 *   ② 三个操作用 useCallback 固定引用，配合 memo(TodoItem) 才不会白优化（课件 S13）。
 * 每次调用建立自己的 State：逻辑复用不自动共享数据（课件 S7/S10）。
 */
import { useCallback, useState } from 'react';
import { createId, type Todo } from '../todo';

export interface UseTodosResult {
  todos: Todo[];
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
}

export function useTodos(initialTodos: Todo[]): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);

  // 三个 setter 都是函数式更新：依赖数组为空即可，不读 todos 旧快照（课件 S13）
  const addTodo = useCallback((text: string) => {
    setTodos((prev) => [...prev, { id: createId(), text, completed: false }]);
  }, []);

  const toggleTodo = useCallback((id: number) => {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, []);

  const removeTodo = useCallback((id: number) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { todos, addTodo, toggleTodo, removeTodo };
}
