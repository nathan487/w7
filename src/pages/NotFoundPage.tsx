/**
 * NotFoundPage —— 兜底路由页面（W13 新增页面）
 *
 * Route path="*" 命中时渲染，避免未知路径空白页。
 */
import { Link } from 'react-router-dom';
import { SiteNav } from '../components/SiteNav';
import { useTheme } from '../ThemeContext';

export default function NotFoundPage() {
  const { theme } = useTheme();

  return (
    <div className={`page theme-${theme}`} data-theme={theme}>
      <SiteNav />
      <main className="page__card page__card--404">
        <p className="page__eyebrow">404 · NOT FOUND</p>
        <h1>这个路径没有页面</h1>
        <p className="page__lead">路由没有匹配到任何已注册的路径，所以走了兜底页。</p>
        <div className="page__actions">
          <Link to="/" className="page__primary">
            返回首页
          </Link>
          <Link to="/todos" className="page__secondary">
            去 Todo
          </Link>
        </div>
      </main>
    </div>
  );
}
