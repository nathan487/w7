/**
 * server/api.mjs —— Mock API 的共用处理器（dev 中间件 / 生产 Node 服务共用）
 *
 * 只在服务端进程内存里保存数据：进程内刷新页面不丢，重启进程回到种子数据。
 * 它模拟真实 HTTP 语义，供日志里的判断逐条对照课件：
 *  - 404 / 500 是 fulfilled 响应（response.ok=false），不会进 fetch 的 catch；
 *  - 204 没有 body，客户端不应解析 JSON；
 *  - ?fail=... 注入四类错误、?delay=ms 注入延迟，用来验证错误界面与竞态。
 */

const SEED = [
  { id: 101, text: '来自 API：Fetch 的两次 await', completed: false },
  { id: 102, text: '来自 API：检查 response.ok', completed: true },
  { id: 103, text: '来自 API：三态与竞态', completed: false },
];

export function createMockApi() {
  let todos = SEED.map((t) => ({ ...t }));
  let nextId = 200;

  const snapshot = () => todos.map((t) => ({ ...t }));
  const stats = () => ({
    total: todos.length,
    active: todos.filter((t) => !t.completed).length,
    done: todos.filter((t) => t.completed).length,
  });

  async function handle({ method = 'GET', path = '/', params = new URLSearchParams(), body = null }) {
    const delay = Number(params.get('delay') ?? 0);
    if (Number.isFinite(delay) && delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 5000)));
    }

    const fail = params.get('fail');
    if (fail !== null) {
      if (fail === 'http500') return { status: 500, body: { error: '服务器内部错误 (500)' } };
      if (fail === 'http404') return { status: 404, body: { error: '资源不存在 (404)' } };
      if (fail === 'parse') return { status: 200, body: '<html>不是 JSON</html>', raw: true };
      if (fail === 'business') return { status: 200, body: { ok: false, error: '业务处理失败' } };
    }

    const m = method.toUpperCase();

    if (path === '/todos' && m === 'GET') {
      return { status: 200, body: snapshot() };
    }
    if (path === '/todos' && m === 'POST') {
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (text === '') return { status: 400, body: { error: 'text 不能为空' } };
      const todo = { id: nextId++, text, completed: false };
      todos.push(todo);
      return { status: 201, body: { ...todo } };
    }

    const one = /^\/todos\/(\d+)$/.exec(path);
    if (one !== null) {
      const id = Number(one[1]);
      const index = todos.findIndex((t) => t.id === id);
      if (index === -1) return { status: 404, body: { error: '任务不存在' } };

      if (m === 'PUT') {
        const patch = body ?? {};
        const updated = {
          ...todos[index],
          ...(typeof patch.text === 'string' ? { text: patch.text } : {}),
          ...(typeof patch.completed === 'boolean' ? { completed: patch.completed } : {}),
        };
        todos[index] = updated;
        return { status: 200, body: { ...updated } };
      }
      if (m === 'DELETE') {
        todos.splice(index, 1);
        return { status: 204, body: null };
      }
    }

    if (path === '/stats' && m === 'GET') {
      return { status: 200, body: stats() };
    }
    return { status: 404, body: { error: `无此接口 ${m} ${path}` } };
  }

  return {
    handle,
    reset() {
      todos = SEED.map((t) => ({ ...t }));
      nextId = 200;
    },
  };
}
