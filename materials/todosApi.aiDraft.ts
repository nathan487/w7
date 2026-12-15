import type { Todo } from '../todo';

/** AI 未审查初版（W15 证据链提交 A）：故意保留课件 S11/S13/S14 指出的三类缺陷。 */
const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api';

export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse' | 'abort';

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function classifyError(err: unknown, _status?: number): ApiError {
  // 缺陷：不区分 AbortError，也不按 HTTP 状态码分类
  return new ApiError('network', err instanceof Error ? err.message : '请求失败');
}

export function assertTodoArray(value: unknown): Todo[] {
  // 缺陷：只做类型断言，不做任何运行时校验（as Todo[]）
  return value as Todo[];
}

export async function fetchTodos(options: { signal?: AbortSignal } = {}): Promise<Todo[]> {
  const res = await fetch(`${API_BASE_URL}/todos`, { signal: options.signal });
  const data = await res.json(); // 缺陷：没有检查 res.ok，404/500 被当成成功
  return assertTodoArray(data);
}
