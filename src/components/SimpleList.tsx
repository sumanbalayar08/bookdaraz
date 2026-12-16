import { FlashList } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import { RefreshControl, View } from 'react-native';

import { colors } from '@/constants/theme';

import { EmptyState, ErrorState, Skeleton } from './ui';

interface SimpleListProps<T> {
  items: T[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  onRetry: () => void;
  renderItem: (item: T) => ReactElement;
  keyExtractor: (item: T) => string;
  empty: { title: string; message?: string; action?: ReactElement };
  header?: ReactElement;
}

/** Single-column virtualized list with skeleton / empty / error / pull-to-refresh. */
export function SimpleList<T>({ items, loading, refreshing, error, onRefresh, onRetry, renderItem, keyExtractor, empty, header }: SimpleListProps<T>) {
  if (loading) {
    return (
      <View>
        {header}
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="mb-3 h-32 w-full rounded-xl" />
        ))}
      </View>
    );
  }
  return (
    <FlashList
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        error ? <ErrorState message={error} onRetry={onRetry} /> : <EmptyState title={empty.title} message={empty.message} action={empty.action} />
      }
      ListFooterComponent={<View className="h-8" />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      showsVerticalScrollIndicator={false}
    />
  );
}
