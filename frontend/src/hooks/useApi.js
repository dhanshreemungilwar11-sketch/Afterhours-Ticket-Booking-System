import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/apiError';

/**
 * Runs an async request and tracks { data, error, loading }.
 * If requests overlap (fast typing in search), only the latest result is kept,
 * so an old slow response can't overwrite a newer one.
 */
export function useApi(request, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const latestCall = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(request, deps);

  const execute = useCallback(async () => {
    const callId = ++latestCall.current;
    setLoading(true);
    setError(null);
    try {
      const result = await run();
      if (mounted.current && callId === latestCall.current) setData(result);
      return result;
    } catch (err) {
      if (mounted.current && callId === latestCall.current) setError(getErrorMessage(err));
      return undefined;
    } finally {
      if (mounted.current && callId === latestCall.current) setLoading(false);
    }
  }, [run]);

  useEffect(() => {
    if (immediate) execute();
  }, [execute, immediate]);

  return { data, error, loading, reload: execute, setData };
}
