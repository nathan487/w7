/**
 * useStats —— W15 独立统计 Hook（课件 S23/S25）
 *
 * 与 useApiTodos 各发各的请求、各有自己的 loading/error/data。
 * stats 失败只影响统计区，不整页空白；不用 Promise.all 把两者绑在一起。
 */
import { useCallback, useEffect, useState } from 'react';
import { ApiError, fetchStats, type FetchOptions, type Stats } from '../api/todos';

export interface UseStatsResult {
  stats: Stats | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return `${err.kind}: ${err.message}`;
  if (err instanceof Error) return err.message;
  return '请求失败';
}

export function useStats(fail?: FetchOptions['fail']): UseStatsResult {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        const data = await fetchStats({ signal: controller.signal, fail });
        if (!disposed && !controller.signal.aborted) setStats(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (disposed || controller.signal.aborted) return;
        setError(messageOf(err));
      } finally {
        if (!disposed) setLoading(false);
      }
    }

    void load();
    return () => {
      disposed = true;
      controller.abort();
    };
  }, [attempt, fail]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { stats, loading, error, retry };
}
