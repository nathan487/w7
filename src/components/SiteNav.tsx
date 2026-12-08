/**
 * SiteNav —— 站内导航（W13 / 任务 3）
 *
 * 用 Link / NavLink 而不是 <a>：SPA 内部导航不整页刷新，组件树不卸载。
 * NavLink 的 isActive 用来标记当前所在页（首页要加 end，否则 '/' 前缀会一直匹配）。
 */
import { Link, NavLink } from 'react-router-dom';
import { useTheme } from '../ThemeContext';

type NavClassProps = { isActive: boolean };

export function SiteNav() {
  const { theme } = useTheme();
  const navClass = ({ isActive }: NavClassProps) =>
    isActive ? 'site-nav__link is-active' : 'site-nav__link';

  return (
    <nav className={`site-nav theme-${theme}`} aria-label="站内导航">
      <Link to="/" className="site-nav__brand">
        TODO V4.0 <span>RC</span>
      </Link>
      <div className="site-nav__links">
        <NavLink to="/" end className={navClass}>
          首页
        </NavLink>
        <NavLink to="/todos" className={navClass}>
          Todo
        </NavLink>
        <NavLink to="/archive" className={navClass}>
          Archive
        </NavLink>
      </div>
    </nav>
  );
}
