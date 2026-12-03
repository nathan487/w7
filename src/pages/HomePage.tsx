/**
 * HomePage —— 项目首页（W13 新增页面）
 *
 * 简单首页：说明本次升级做了什么，给出进入 Todo 的入口。
 * 主题样式从 useTheme 读取，写在根节点 data-theme 上，和 TodoApp 同一套机制。
 */
import { Link } from 'react-router-dom';
import { SiteNav } from '../components/SiteNav';
import { useTheme } from '../ThemeContext';

export default function HomePage() {
  const { theme } = useTheme();

  return (
    <div className={`page theme-${theme}`} data-theme={theme}>
      <SiteNav />
      <main className="page__card">
        <p className="page__eyebrow">TODO · V4.0 RC</p>
        <h1>从单页组件，到多页工程</h1>
        <p className="page__lead">
          这一版把 Todo
          搬进了独立路由，补上生产构建与预览流程。原有待办、筛选、搜索和主题切换全部保留。
        </p>
        <div className="page__actions">
          <Link to="/todos" className="page__primary">
            进入 Todo 页面 →
          </Link>
          <span className="page__hint">地址栏输入任意未匹配路径可查看 404 兜底页</span>
        </div>
        <ul className="page__facts">
          <li>
            <strong>三个路由</strong>
            <span>/ · /todos · *</span>
          </li>
          <li>
            <strong>状态不丢</strong>
            <span>切页靠 localStorage 恢复</span>
          </li>
          <li>
            <strong>工程交付</strong>
            <span>类型检查 → 构建 → 预览</span>
          </li>
        </ul>
      </main>
    </div>
  );
}
