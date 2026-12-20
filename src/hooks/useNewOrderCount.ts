import { useEffect, useState } from 'react';

import { subscribeNewOrderCount } from '@/services/orders';

/** Live count of orders waiting for admin. Pass `false` for non-admins: the rules block them. */
export function useNewOrderCount(enabled: boolean): number {
  const [count, setCount] = useState(0);
  useEffect(() => (enabled ? subscribeNewOrderCount(setCount) : undefined), [enabled]);
  return enabled ? count : 0;
}
