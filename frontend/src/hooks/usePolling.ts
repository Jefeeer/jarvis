import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../services/api';

interface PollState<T> {
  data: T | null;
  error: string | null;
  offline: boolean;
  loading: boolean;
}

/**
 * Polls an async fetcher on an interval. Fetches immediately, then every
 * `intervalMs`. Cleans up on unmount. Keeps last good `data` on transient error
 * so the UI doesn't flicker to empty.
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  intervalMs: number,
): PollState<T> {
  const [state, setState] = useState<PollState<T>>({
    data: null,
    error: null,
    offline: false,
    loading: true,
  });

  // Keep the latest fetcher without restarting the interval every render.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let alive = true;

    const tick = async () => {
      try {
        const data = await fetcherRef.current();
        if (!alive) return;
        setState({ data, error: null, offline: false, loading: false });
      } catch (err) {
        if (!alive) return;
        const offline = err instanceof ApiError && err.offline;
        const message = err instanceof Error ? err.message : 'Unknown error';
        setState((prev) => ({
          data: prev.data,
          error: message,
          offline,
          loading: false,
        }));
      }
    };

    tick();
    const id = setInterval(tick, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [intervalMs]);

  return state;
}
