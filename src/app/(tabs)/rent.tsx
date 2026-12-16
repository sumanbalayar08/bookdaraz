import { useState } from 'react';
import { View } from 'react-native';

import { BookGrid } from '@/components/BookGrid';
import { CategoryChips } from '@/components/CategoryChips';
import { LocationFilter, type LocationValue } from '@/components/LocationFilter';
import { Screen } from '@/components/Screen';
import { InfoNotice, ScreenHeader } from '@/components/ui';
import { useBooksFeed } from '@/hooks/useBooksFeed';
import { useCategories } from '@/hooks/useCategories';
import { useT } from '@/i18n';

export default function RentScreen() {
  const t = useT();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [place, setPlace] = useState<LocationValue>(null);
  const { categories } = useCategories();
  const feed = useBooksFeed({ mode: 'rent', categoryId, districts: place?.districts });

  return (
    <Screen>
      <ScreenHeader title={t('rent.title')} />
      <InfoNotice text={t('rent.notice')} />
      <View className="mt-3">
        <LocationFilter value={place} onChange={setPlace} />
      </View>
      <View className="my-2">
        <CategoryChips categories={categories} selectedId={categoryId} onSelect={setCategoryId} />
      </View>
      <BookGrid
        mode="rent"
        books={feed.items}
        loading={feed.loading}
        refreshing={feed.refreshing}
        loadingMore={feed.loadingMore}
        error={feed.error}
        onRefresh={feed.refresh}
        onRetry={feed.retry}
        onEndReached={feed.loadMore}
        empty={place ? { title: t('loc.empty'), message: t('loc.emptyBody') } : { title: t('rent.empty'), message: t('rent.emptyBody') }}
      />
    </Screen>
  );
}
