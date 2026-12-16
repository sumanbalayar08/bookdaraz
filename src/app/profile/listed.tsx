import { router } from 'expo-router';
import { useCallback } from 'react';

import { ListingRow } from '@/components/ListingRow';
import { Screen } from '@/components/Screen';
import { SimpleList } from '@/components/SimpleList';
import { Button, ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useAsyncList } from '@/hooks/useAsyncList';
import { useT } from '@/i18n';
import { useBookActions } from '@/hooks/useBookActions';
import { listMyBooks } from '@/services/books';

export default function ListedBooksScreen() {
  const t = useT();
  const profile = useProfile();
  const fetcher = useCallback(async () => (await listMyBooks(profile.id)).filter((b) => b.status !== 'sold'), [profile.id]);
  const list = useAsyncList(fetcher);
  const { confirmDelete, confirmSold } = useBookActions(list.retry);

  return (
    <Screen>
      <ScreenHeader title={t('profile.listed')} back />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(b) => b.id}
        empty={{
          title: t('listed.empty'),
          message: t('listed.emptyBody'),
          action: <Button title={t('home.listBook')} size="sm" onPress={() => router.navigate('/sell')} />,
        }}
        renderItem={(book) => (
          <ListingRow book={book}>
            <Button title={t('common.edit')} size="sm" variant="secondary" icon="create-outline" onPress={() => router.push({ pathname: '/book/edit/[id]', params: { id: book.id } })} />
            {book.status === 'approved' && book.isForSale && (
              <Button title={t('actions.soldConfirm')} size="sm" variant="secondary" icon="checkmark-done-outline" onPress={() => confirmSold(book)} />
            )}
            <Button title={t('common.delete')} size="sm" variant="ghost" icon="trash-outline" onPress={() => confirmDelete(book)} />
          </ListingRow>
        )}
      />
    </Screen>
  );
}
