import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { BookGrid } from '@/components/BookGrid';
import { CategoryChips } from '@/components/CategoryChips';
import { LocationFilter, type LocationValue } from '@/components/LocationFilter';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { ScreenHeader } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useBooksFeed, useDebounced } from '@/hooks/useBooksFeed';
import { useCategories } from '@/hooks/useCategories';
import { useT } from '@/i18n';
import { FONTS, Text } from '@/components/Text';

const toNumber = (v: string) => (/^\d+$/.test(v) ? Number(v) : null);

function placeFromParams(ids?: string, kind?: 'district' | 'near'): LocationValue {
  return ids && kind ? { kind, districts: ids.split(',') } : null;
}

export default function BuyScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ q?: string; category?: string; place?: string; placeKind?: 'district' | 'near'; placeAt?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(params.category ?? null);
  const [place, setPlace] = useState<LocationValue>(() => placeFromParams(params.place, params.placeKind));
  const [showPrice, setShowPrice] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const { categories } = useCategories();

  // Home → Buy navigation passes q / category; apply when they change (adjust-state-during-render pattern).
  const [seenParams, setSeenParams] = useState({ q: params.q, category: params.category });
  if (seenParams.q !== params.q || seenParams.category !== params.category) {
    setSeenParams({ q: params.q, category: params.category });
    if (params.q !== undefined && params.q !== seenParams.q) setQuery(params.q);
    if (params.category !== undefined && params.category !== seenParams.category) setCategoryId(params.category || null);
  }

  // `placeAt` changes on every tap, so choosing the same place on Home again still applies.
  const [seenPlaceAt, setSeenPlaceAt] = useState(params.placeAt);
  if (seenPlaceAt !== params.placeAt) {
    setSeenPlaceAt(params.placeAt);
    if (params.placeAt) setPlace(placeFromParams(params.place, params.placeKind));
  }

  const search = useDebounced(query.trim());
  const feed = useBooksFeed({ mode: 'sale', categoryId, search, districts: place?.districts });

  // Price range is filtered on the loaded page (Firestore can't range-filter price while sorting by date).
  const min = toNumber(minPrice);
  const max = toNumber(maxPrice);
  const books = useMemo(
    () => feed.items.filter((b) => (min == null || b.salePrice >= min) && (max == null || b.salePrice <= max)),
    [feed.items, min, max],
  );
  const priceActive = min != null || max != null;

  const header = (
    <View className="pb-2">
      <ScreenHeader title={t('buy.title')} />
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <SearchBar value={query} onChangeText={setQuery} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('buy.priceFilter')}
          onPress={() => setShowPrice((s) => !s)}
          className="h-12 w-12 items-center justify-center rounded-2xl border"
          style={{ borderColor: priceActive ? '#0F766E' : '#F3F4F6', backgroundColor: priceActive ? '#F0FDFA' : '#F9FAFB' }}>
          <Ionicons name="options-outline" size={20} color={priceActive ? colors.primary : colors.textMuted} />
        </Pressable>
      </View>
      {showPrice && (
        <View className="mt-3 flex-row items-center gap-2">
          <TextInput
            value={minPrice}
            onChangeText={setMinPrice}
            placeholder={t('buy.min')}
            keyboardType="number-pad"
            placeholderTextColor="#9CA3AF"
            className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-base text-gray-900"
            style={{ fontFamily: FONTS.medium }}
          />
          <Text className="text-gray-400">–</Text>
          <TextInput
            value={maxPrice}
            onChangeText={setMaxPrice}
            placeholder={t('buy.max')}
            keyboardType="number-pad"
            placeholderTextColor="#9CA3AF"
            className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-base text-gray-900"
            style={{ fontFamily: FONTS.medium }}
          />
          {priceActive && (
            <Pressable
              onPress={() => {
                setMinPrice('');
                setMaxPrice('');
              }}
              hitSlop={8}>
              <Text className="text-sm font-semibold text-primary-700">{t('common.clear')}</Text>
            </Pressable>
          )}
        </View>
      )}
      <View className="mt-3">
        <LocationFilter value={place} onChange={setPlace} />
      </View>
      <View className="mt-2">
        <CategoryChips categories={categories} selectedId={categoryId} onSelect={setCategoryId} />
      </View>
    </View>
  );

  return (
    <Screen>
      {/* Kept outside the list so the search input never remounts (keyboard stays open while results load). */}
      {header}
      <BookGrid
        books={books}
        loading={feed.loading}
        refreshing={feed.refreshing}
        loadingMore={feed.loadingMore}
        error={feed.error}
        onRefresh={feed.refresh}
        onRetry={feed.retry}
        onEndReached={feed.loadMore}
        empty={
          place
            ? { title: t('loc.empty'), message: t('loc.emptyBody') }
            : search || categoryId || priceActive
            ? { title: t('buy.noMatch'), message: t('buy.noMatchBody') }
            : { title: t('buy.empty'), message: t('buy.emptyBody') }
        }
      />
    </Screen>
  );
}
