import { useCallback } from 'react';

import { ListingRow } from '@/components/ListingRow';
import { Screen } from '@/components/Screen';
import { SimpleList } from '@/components/SimpleList';
import { ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useAsyncList } from '@/hooks/useAsyncList';
import { useT } from '@/i18n';
import { listMyBooks } from '@/services/books';

export default function SoldBooksScreen() {
  const t = useT();
  const profile = useProfile();
  const fetcher = useCallback(async () => (await listMyBooks(profile.id)).filter((b) => b.status === 'sold'), [profile.id]);
  const list = useAsyncList(fetcher);

  return (
    <Screen>
      <ScreenHeader title={t('profile.sold')} back />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(b) => b.id}
        empty={{ title: t('sold.empty'), message: t('sold.emptyBody') }}
        renderItem={(book) => <ListingRow book={book} />}
      />
    </Screen>
  );
}
