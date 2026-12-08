/**
 * TodoItem —— 一行任务，只做「展示 + 把点击翻译成回调」。
 *
 * Props 约束：todo 只读。这里没有 `todo.completed = ...`，也没有
 * `const current = todo; current.completed = true` 这种「const 不等于冻结对象」的坑（课件 S13）。
 */
import { memo } from 'react';
import type { Todo } from '../todo';
import { useTheme } from '../ThemeContext';

export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (id: number) => void;
}

function TodoItemView({ todo, onToggle, onDelete, onEdit }: TodoItemProps) {
  // 消费者②：TodoItem 位于 TodoApp → TodoList → TodoItem 第三层，
  // 中间层 TodoList 完全不用碰 theme，这就是 Context 免去「回调穿透」的价值。
  const { theme } = useTheme();

  // W14 任务 3：渲染日志，优化前在搜索框打字会反复打印（课件 S11）
  console.log('TodoItem rendered:', todo.text);

  return (
    <li
      className={`todo-item todo-item--${theme} ${todo.completed ? 'done' : ''}`}
      data-id={todo.id}
      draggable
      title="按住拖动可调整顺序"
    >
      <span className="todo-item__text">{todo.text}</span>
      <span className="todo-item__actions">
        {/* onClick={fn} 传函数本身；写 onClick={fn()} 会在渲染时就调用（课件 S18） */}
        <button
          type="button"
          className="todo-item__toggle"
          onClick={() => onToggle(todo.id)}
          aria-label={`切换完成状态：${todo.text}`}
        >
          完成
        </button>
        <button
          type="button"
          className="todo-item__edit"
          onClick={() => onEdit(todo.id)}
          aria-label={`编辑：${todo.text}`}
        >
          编辑
        </button>
        <button
          type="button"
          className="todo-item__delete"
          onClick={() => onDelete(todo.id)}
          aria-label={`删除：${todo.text}`}
        >
          删除
        </button>
      </span>
    </li>
  );
}

/**
 * W14 任务 4：memo 比较前后 Props，只跳过「父级更新引起的」重渲染。
 * 自身 State / Context 变化仍会渲染；传新对象 { ...todo } 也会让浅比较失效（课件 S12/S15）。
 */
export const TodoItem = memo(TodoItemView);
