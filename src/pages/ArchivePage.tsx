/**
 * ArchivePage —— W14 新增的最小演示页（纯内存，不做归档流程）
 *
 * 课件 S4/S9：只在路由里挂一个「调用 useTodos 的第二个页面」，用来验证
 * TodoPage 加任务 A 后这里不出现、这里加任务 B 后 TodoPage 也不出现。
 * 不复用 TodoApp 的持久化 State，也不重写任何已有业务组件。
 */
import { HookTodosDemo } from '../components/HookTodosDemo';
import { SiteNav } from '../components/SiteNav';
import { useTodos } from '../hooks/useTodos';
import { useTheme } from '../ThemeContext';

export default function ArchivePage() {
  const { theme } = useTheme();
  // 与 TodoPage 调用同一个函数定义，但这里是独立的 useState 实例（任务 B）
  const hook = useTodos([{ id: 2, text: '任务B', completed: true }]);

  return (
    <div className={`page theme-${theme}`} data-theme={theme}>
      <SiteNav />
      <main className="page__card">
        <p className="page__eyebrow">TODO · V4.0 · HOOK DEMO</p>
        <h1>归档演示页</h1>
        <p className="page__lead">
          本页是 useTodos 的最小演示：与 TodoPage 调用同一个 Hook，但两份 State 彼此独立。
          在这里添加的任务不会出现在 TodoPage。
        </p>
        <HookTodosDemo label="ArchivePage" hook={hook} />
      </main>
    </div>
  );
}
