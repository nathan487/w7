/**
 * App.tsx —— 应用级路由（W13 / V4.0 RC）
 *
 * 本周不重写 Todo 业务：这里只做「URL → 页面」的映射。
 * 三个 Route 直接集中写在 App.tsx（课件 S19 方案 A）：只有三个路由，
 * 抽离成独立 routes 文件反而多一层跳转，AI 的抽离建议先审查再决定。
 * BrowserRouter 包裹 Routes，兜底路由 path="*" 必须放最后。
 */
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ArchivePage from './pages/ArchivePage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import TodoPage from './pages/TodoPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/todos" element={<TodoPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
