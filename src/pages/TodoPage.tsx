/**
 * TodoPage —— 承载原有 Todo 的路由页面（W13 新增页面）
 *
 * 直接复用 W12 的 TodoApp 容器组件：它是唯一持有 todos state 的地方，
 * 里面已经有 createInitialTodos / 单 Effect 持久化 / 筛选搜索拖拽等全部逻辑。
 * 本周只给它套一层路由页面 + 站内导航，业务组件一行都不重写（课件 S6）。
 *
 * 路由切走时本页连同 TodoApp 一起卸载：useState 重置、useEffect 重跑，
 * 再回来靠 localStorage 惰性初始化恢复数据（课件 S9 的提示）。
 */
import { SiteNav } from '../components/SiteNav';
import TodoApp from '../components/TodoApp';

export default function TodoPage() {
  return (
    <div className="page page--todo">
      <SiteNav />
      <TodoApp />
    </div>
  );
}
