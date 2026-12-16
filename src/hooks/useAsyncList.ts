import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { errorMessage } from '@/services/firestore';

/** Loads a list when the screen is focused; supports pull-to-refresh and retry. */
export function useAsyncList<T>(fetcher: () => Promise<T[]>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  const load = useCallback(
    async (kind: 'auto' | 'refresh' = 'auto') => {
      if (kind === 'refresh') setRefreshing(true);
      else if (!loadedOnce.current) setLoading(true);
      setError(null);
      try {
        setItems(await fetcher());
        loadedOnce.current = true;
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetcher],
  );

  // Refresh silently each time the screen regains focus (e.g. after editing).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { items, setItems, loading, refreshing, error, refresh: () => load('refresh'), retry: () => load() };
}
