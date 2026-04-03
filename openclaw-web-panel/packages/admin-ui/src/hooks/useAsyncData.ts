import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsyncData<T>(loader: () => Promise<T>, immediate = true) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(immediate);
  const [error, setError] = useState<string>('');
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await loaderRef.current();
      setData(next);
      return next;
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason || '加载失败');
      setError(message);
      throw reason;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!immediate) {
      return;
    }

    reload().catch(() => undefined);
  }, [immediate, reload]);

  return {
    data,
    setData,
    loading,
    error,
    reload,
  };
}
