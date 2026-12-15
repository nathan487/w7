/**
 * useApiTodos —— W15 API 版任务列表 Hook（三态 + 生命周期 + 竞态 + CRUD）
 *
 * 与 W14 的 useTodos（纯内存演示）并存：本 Hook 只负责「来自后端的数据」，
 * 不碰 localStorage，也不改 TodoApp 的既有状态（课件 S23：按数据职责划分 Hook）。
 * 课件 S16/S18/S19/S21：useEffect 依赖决定何时发；清理函数取消旧请求 + 识别取消状态；
 * finally 收 loading；用请求序号兜底「旧响应覆盖新数据」的竞态。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
  type FetchOptions,
} from '../api/todos';
import type { Todo } from '../todo';

export interface UseApiTodosResult {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  submitting: boolean;
  retry: () => void;
  reload: () => void;
  add: (text: string) => Promise<void>;
  toggle: (id: number, completed: boolean) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return `${err.kind}: ${err.message}`;
  if (err instanceof Error) return err.message;
  return '请求失败';
}

/** 判断这次结果是否已经失效：Effect 被清理、请求被取消、或有更新的请求发出 */
function isStale(disposed: boolean, controller: AbortController, id: number, current: number): boolean {
  return disposed || controller.signal.aborted || id !== current;
}

export function useApiTodos(fail?: FetchOptions['fail']): UseApiTodosResult {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // 请求序号：即使 abort 因浏览器差异没抛 AbortError，旧响应也不会覆盖新数据（课件 S21）
  const requestId = useRef(0);
  // 防重复的同步锁：submitting 是 state，同一次事件循环里两次点击读到的都是旧值，
  // 挡不住连续点击；用 ref 立即上锁才是真的「只发一次」（disabled 只是 UI 层，课件 S28）
  const submittingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const id = ++requestId.current;
    let disposed = false;

    setLoading(true);
    setError(null);

    async function load() {
      try {
        const data = await fetchTodos({ signal: controller.signal, fail });
        if (isStale(disposed, controller, id, requestId.current)) return;
        setTodos(data);
      } catch (err) {
        // 取消不是错误：既不更新数据，也不写 error（课件 S18/S20）
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (isStale(disposed, controller, id, requestId.current)) return;
        setError(messageOf(err));
      } finally {
        // finally 一定执行；跳过的是「失效 Effect」的状态更新，不是 finally 本身（课件 S20）
        if (!isStale(disposed, controller, id, requestId.current)) setLoading(false);
      }
    }

    void load();
    return () => {
      disposed = true;
      controller.abort();
    };
  }, [attempt, fail]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const add = useCallback(async (text: string) => {
    if (submittingRef.current) return; // ref 同步上锁：挡住同一轮事件里的第二次点击
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const created = await createTodo(text);
      setTodos((prev) => [...prev, created]); // POST 成功后本地追加，不依赖 useEffect 重拉（课件 S29）
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  const toggle = useCallback(async (id: number, completed: boolean) => {
    try {
      const updated = await updateTodo(id, completed);
      setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  const remove = useCallback(async (id: number) => {
    try {
      await deleteTodo(id);
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  return { todos, loading, error, submitting, retry, reload, add, toggle, remove };
}
