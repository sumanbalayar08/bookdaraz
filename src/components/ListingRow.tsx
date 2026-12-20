import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { BOOK_STATUS } from '@/constants/labels';
import { useT } from '@/i18n';
import { formatNPR } from '@/lib/format';
import type { Book } from '@/types';

import { BookPlaceholder } from './svg';
import { Badge } from './ui';
import { Text } from '@/components/Text';

/** Compact book row for My Listings / admin queues. */
function ListingRowBase({ book, children, subtitle }: { book: Book; children?: ReactNode; subtitle?: string }) {
  const t = useT();
  const status = BOOK_STATUS[book.status];
  return (
    <View className="mb-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm shadow-black/5">
      <Pressable className="flex-row active:opacity-70" onPress={() => router.push({ pathname: '/book/[id]', params: { id: book.id } })}>
        <View className="h-24 w-[72px] overflow-hidden rounded-md bg-gray-100">
          {book.thumbnail ? <Image source={{ uri: book.thumbnail }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <BookPlaceholder />}
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-sm font-semibold text-gray-900" numberOfLines={2}>
            {book.title}
          </Text>
          <Text className="mt-0.5 text-xs text-gray-500" numberOfLines={1}>
            {subtitle ?? book.author}
          </Text>
          <Text className="mt-1 text-sm font-bold text-primary-700">{formatNPR(book.salePrice)}</Text>
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            <Badge label={t(status.key)} tone={status.tone} />
            {book.isForSale && <Badge label={t('listing.sale')} tone="gray" />}
            {book.isForRent && <Badge label={t('book.rentTag')} tone="gray" />}
            {book.isRented && <Badge label={t('listing.rentedOut')} tone="amber" />}
            {book.isReserved && <Badge label={t('listing.reserved')} tone="amber" />}
            {book.isFeatured && <Badge label={t('listing.featured')} tone="blue" />}
          </View>
        </View>
      </Pressable>
      {children && <View className="mt-3 flex-row flex-wrap gap-2 border-t border-gray-100 pt-3">{children}</View>}
    </View>
  );
}

export const ListingRow = memo(ListingRowBase);
