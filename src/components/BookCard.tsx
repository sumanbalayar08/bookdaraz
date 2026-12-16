import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { districtName } from '@/constants/districts';
import { conditionLabel } from '@/constants/labels';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/i18n';
import { formatNPR } from '@/lib/format';
import type { Book } from '@/types';

import { BookPlaceholder } from './svg';
import { Text } from './Text';
import { Skeleton } from './ui';

interface BookCardProps {
  book: Book;
  /** Fixed width for horizontal rails; omit to fill the grid column. */
  width?: number;
  /** Show rent fee instead of sale price. */
  mode?: 'sale' | 'rent';
}

function BookCardBase({ book, width, mode = 'sale' }: BookCardProps) {
  const { lang, t } = useLanguage();
  const place = districtName(book.district, lang);
  const showRent = mode === 'rent' && book.rentFee != null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${book.title} ${t('book.by')} ${book.author}`}
      onPress={() => router.push({ pathname: '/book/[id]', params: { id: book.id } })}
      // Plain style object: NativeWind's Pressable interop drops function-form `style`, which lost the rail width.
      style={width ? { width } : { flex: 1 }}
      className="active:opacity-90">
      <View className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md shadow-black/5" style={{ elevation: 2 }}>
        {/* Cover */}
        <View className="aspect-[3/4] w-full bg-primary-50">
          {book.thumbnail ? (
            <Image
              source={{ uri: book.thumbnail }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={180}
              recyclingKey={book.id}
              cachePolicy="memory-disk"
            />
          ) : (
            <BookPlaceholder />
          )}
          <View className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5">
            <Text className="text-[10px] font-bold text-gray-800">{conditionLabel(book.condition, t)}</Text>
          </View>
          {book.isForRent && mode === 'sale' && (
            <View className="absolute right-2 top-2 rounded-full bg-primary-700 px-2 py-0.5">
              <Text className="text-[10px] font-bold text-white">{t('book.rentTag')}</Text>
            </View>
          )}
          {book.isFeatured && (
            <View className="absolute bottom-2 left-2 flex-row items-center rounded-full bg-amber-400 px-2 py-0.5">
              <Text className="text-[10px] font-bold text-amber-950">{t('book.featured')}</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View className="px-3 pb-3 pt-2.5">
          {/* Fixed slots (2-line title, author, location) keep every card the same height in rails and grid rows. */}
          <Text className="text-[13px] font-bold leading-[18px] text-gray-900" numberOfLines={2} style={{ minHeight: 36 }}>
            {book.title}
          </Text>
          <Text className="mt-0.5 text-xs text-gray-500" numberOfLines={1}>
            {book.author || ' '}
          </Text>
          <View className="mt-1 h-4 flex-row items-center" style={{ opacity: place ? 1 : 0 }} accessibilityElementsHidden={!place}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
            <Text className="ml-0.5 flex-1 text-[11px] text-gray-500" numberOfLines={1}>
              {place || ' '}
            </Text>
          </View>
          <View className="mt-2 flex-row items-end justify-between">
            {showRent ? (
              <Text className="text-[15px] font-extrabold text-primary-700" numberOfLines={1}>
                {formatNPR(book.rentFee ?? 0)}
                <Text className="text-[11px] font-medium text-gray-500"> / {t('book.daysShort', { n: book.rentPeriodDays ?? 0 })}</Text>
              </Text>
            ) : (
              <Text className="text-[15px] font-extrabold text-primary-700" numberOfLines={1}>
                {formatNPR(book.salePrice)}
              </Text>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** Memoized: list rows re-render only when their book changes. */
export const BookCard = memo(BookCardBase);

export function BookCardSkeleton({ width }: { width?: number }) {
  return (
    <View style={width ? { width } : { flex: 1 }} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
      <View className="gap-2 p-3">
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </View>
    </View>
  );
}
