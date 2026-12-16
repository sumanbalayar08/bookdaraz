import { useWindowDimensions } from 'react-native';

/** Responsive grid: 2 columns on phones, 3 on small tablets, 4 on large screens. */
export function useGridColumns(): number {
  const { width } = useWindowDimensions();
  if (width >= 1000) return 4;
  if (width >= 640) return 3;
  return 2;
}
