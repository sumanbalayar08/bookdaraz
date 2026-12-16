import { useEffect, useState } from 'react';

import { fetchCategories } from '@/services/stats';
import type { Category } from '@/types';

/** Categories, cached for the session after the first load. */
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchCategories()
      .then((c) => alive && setCategories(c))
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { categories, loading };
}
