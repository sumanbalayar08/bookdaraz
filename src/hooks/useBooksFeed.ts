import type { QueryDocumentSnapshot } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchBooksPage, type BooksPage, type BrowseOptions } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import type { Book } from '@/types';

const toIds = (key: string) => (key ? key.split(',') : []);

/**
 * Paginated Buy/Rent feed. Reloads when options change; ignores stale responses
 * (e.g. the user types quickly in search) so results never flicker out of order.
 */
export function useBooksFeed({ mode, categoryId = null, search = '', districts }: BrowseOptions) {
  // A string key keeps effects stable when callers pass a new array with the same ids.
  const districtKey = districts?.join(',') ?? '';
  const [items, setItems] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const cursor = useRef<QueryDocumentSnapshot | null>(null);
  const requestId = useRef(0);

  // When filters change, show the skeleton immediately (state adjusted during render, not in an effect).
  const key = `${mode}|${categoryId ?? ''}|${search}|${districtKey}|${reloadNonce}`;
  const [activeKey, setActiveKey] = useState(key);
  if (activeKey !== key) {
    setActiveKey(key);
    setLoading(true);
    setError(null);
  }

  const applyFirstPage = useCallback((page: BooksPage) => {
    cursor.current = page.cursor;
    setItems(page.items);
    setHasMore(page.hasMore);
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    fetchBooksPage({ mode, categoryId, search, districts: toIds(districtKey) }, null)
      .then((page) => id === requestId.current && applyFirstPage(page))
      .catch((e) => id === requestId.current && setError(errorMessage(e)))
      .finally(() => id === requestId.current && setLoading(false));
  }, [mode, categoryId, search, districtKey, reloadNonce, applyFirstPage]);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setRefreshing(true);
    try {
      const page = await fetchBooksPage({ mode, categoryId, search, districts: toIds(districtKey) }, null);
      if (id === requestId.current) {
        applyFirstPage(page);
        setError(null);
      }
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e));
    } finally {
      setRefreshing(false);
    }
  }, [mode, categoryId, search, districtKey, applyFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading || !cursor.current) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const page = await fetchBooksPage({ mode, categoryId, search, districts: toIds(districtKey) }, cursor.current);
      if (id !== requestId.current) return;
      cursor.current = page.cursor;
      setItems((prev) => {
        const seen = new Set(prev.map((b) => b.id));
        return [...prev, ...page.items.filter((b) => !seen.has(b.id))];
      });
      setHasMore(page.hasMore);
    } catch {
      // Keep what we have; user can pull to refresh.
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, loading, mode, categoryId, search, districtKey]);

  return {
    items,
    loading,
    refreshing,
    loadingMore,
    error,
    hasMore,
    refresh,
    retry: () => setReloadNonce((n) => n + 1),
    loadMore,
  };
}

/** Delays a fast-changing value (search typing) so we query Firestore at most every `ms`. */
export function useDebounced<T>(value: T, ms = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}
