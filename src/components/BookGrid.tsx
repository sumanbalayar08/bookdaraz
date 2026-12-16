import { FlashList } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useGridColumns } from '@/hooks/useGridColumns';
import type { Book } from '@/types';

import { BookCard, BookCardSkeleton } from './BookCard';
import { EmptyState, ErrorState } from './ui';

interface BookGridProps {
  books: Book[];
  loading: boolean;
  refreshing: boolean;
  loadingMore?: boolean;
  error: string | null;
  onRefresh: () => void;
  onRetry: () => void;
  onEndReached?: () => void;
  header?: ReactElement;
  empty: { title: string; message?: string };
  mode?: 'sale' | 'rent';
}

/** Virtualized, responsive book grid with skeleton, empty, error and pull-to-refresh states. */
export function BookGrid({ books, loading, refreshing, loadingMore, error, onRefresh, onRetry, onEndReached, header, empty, mode }: BookGridProps) {
  const columns = useGridColumns();

  if (loading) {
    return (
      <View className="flex-1">
        {header}
        <View className="flex-row flex-wrap">
          {Array.from({ length: columns * 2 }, (_, i) => (
            <View key={i} style={{ width: `${100 / columns}%` }} className="p-1.5">
              <BookCardSkeleton />
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <FlashList
      data={books}
      key={columns} // re-layout when rotating / resizing
      numColumns={columns}
      keyExtractor={(b) => b.id}
      renderItem={({ item }) => (
        <View className="flex-1 p-1.5">
          <BookCard book={item} mode={mode} />
        </View>
      )}
      ListHeaderComponent={header}
      ListEmptyComponent={error ? <ErrorState message={error} onRetry={onRetry} /> : <EmptyState title={empty.title} message={empty.message} />}
      ListFooterComponent={loadingMore ? <ActivityIndicator className="my-6" color={colors.primary} /> : <View className="h-6" />}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
    />
  );
}
