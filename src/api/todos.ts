/**
 * src/api/todos.ts —— W15 API 层（审查后修复版）
 *
 * 课件 S26/S13：把 HTTP 请求封装成独立函数；组件只关心「拿到数据 / 拿到错误」。
 * 相对 AI 初版（materials/todosApi.aiDraft.ts）修了四处：
 *   ① 检查 response.ok —— 404/500 是 fulfilled，不查会被当成成功（S11）；
 *   ② 运行时校验 —— Array.isArray 只查顶层，还要逐项 isTodo（S13）；
 *   ③ classifyError 分五类 —— AbortError 单独归类，不当成请求失败（S18/S10）；
 *   ④ 补齐全 CRUD —— DELETE 204 不解析 JSON，PUT 提交完整字段（S28）。
 *
 * 三条红线沿用：不用 any、不用非空断言 !、不靠 as 骗过结构校验。
 */
import { isTodo, type Todo } from '../todo';

const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api';

export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse' | 'abort';

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** 四类问题 + 取消：网络 / HTTP / 业务 / 解析（含两种子类型）/ 主动取消 */
export function classifyError(err: unknown, status?: number): ApiError {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new ApiError('abort', '请求已取消');
  }
  if (err instanceof SyntaxError) {
    return new ApiError('parse', '响应不是合法 JSON');
  }
  if (status !== undefined) {
    if (status === 404) return new ApiError('http', `资源不存在（HTTP ${status}）`, status);
    return new ApiError('http', `服务器返回 HTTP ${status}`, status);
  }
  if (err instanceof TypeError) {
    return new ApiError('network', '网络请求失败（断网 / DNS / CORS）');
  }
  return new ApiError('business', err instanceof Error ? err.message : '请求失败');
}

/** 运行时校验：顶层必须是数组，逐项必须是合法 Todo（不是 as Todo[] 断言） */
export function assertTodoArray(value: unknown): Todo[] {
  if (!Array.isArray(value)) throw new ApiError('parse', '返回数据不是数组');
  const rows: unknown[] = value;
  if (!rows.every(isTodo)) throw new ApiError('parse', '数组中存在不符合 Todo 结构的元素');
  return rows;
}

export function assertTodo(value: unknown): Todo {
  if (!isTodo(value)) throw new ApiError('parse', '返回数据不是合法的 Todo 对象');
  return value;
}

export interface Stats {
  total: number;
  active: number;
  done: number;
}

export function assertStats(value: unknown): Stats {
  if (typeof value !== 'object' || value === null) throw new ApiError('parse', '统计数据不是对象');
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.total !== 'number' ||
    typeof candidate.active !== 'number' ||
    typeof candidate.done !== 'number'
  ) {
    throw new ApiError('parse', '统计数据结构不符合预期');
  }
  return { total: candidate.total, active: candidate.active, done: candidate.done };
}

export interface FetchOptions {
  signal?: AbortSignal;
  /** 仅用于演示错误界面：映射到 Mock API 的 ?fail= 注入参数，不影响正常调用 */
  fail?: 'http500' | 'http404' | 'parse' | 'business';
}

function buildUrl(path: string, options: FetchOptions = {}): string {
  const url = `${API_BASE_URL}${path}`;
  if (options.fail === undefined) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}fail=${options.fail}`;
}

/** GET /todos：signal 透传，先查 ok 再解析，catch 里统一分类 */
export async function fetchTodos(options: FetchOptions = {}): Promise<Todo[]> {
  try {
    const res = await fetch(buildUrl('/todos', options), { signal: options.signal });
    if (!res.ok) throw classifyError(null, res.status);
    const data: unknown = await res.json();
    return assertTodoArray(data);
  } catch (err) {
    if (err instanceof ApiError) throw err; // 保留 http / parse 分类
    throw classifyError(err);
  }
}

export async function fetchStats(options: FetchOptions = {}): Promise<Stats> {
  try {
    const res = await fetch(buildUrl('/stats', options), { signal: options.signal });
    if (!res.ok) throw classifyError(null, res.status);
    return assertStats(await res.json());
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw classifyError(err);
  }
}

/** POST /todos：新建任务 */
export async function createTodo(text: string): Promise<Todo> {
  try {
    const res = await fetch(`${API_BASE_URL}/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw classifyError(null, res.status);
    return assertTodo(await res.json());
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw classifyError(err);
  }
}

/** PUT /todos/:id：切换完成状态 */
export async function updateTodo(id: number, completed: boolean): Promise<Todo> {
  try {
    const res = await fetch(`${API_BASE_URL}/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (!res.ok) throw classifyError(null, res.status);
    return assertTodo(await res.json());
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw classifyError(err);
  }
}

/** DELETE /todos/:id：204 没有 body，不解析 JSON（课件 S28） */
export async function deleteTodo(id: number): Promise<void> {
  try {
    const res = await fetch(`${API_BASE_URL}/todos/${id}`, { method: 'DELETE' });
    if (res.ok && res.status === 204) return;
    if (!res.ok) throw classifyError(null, res.status);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw classifyError(err);
  }
}
