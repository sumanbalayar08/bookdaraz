import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { ListingRow } from '@/components/ListingRow';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SimpleList } from '@/components/SimpleList';
import { Button, ScreenHeader } from '@/components/ui';
import { useAsyncList } from '@/hooks/useAsyncList';
import { deleteBook, listBooksByStatus, setBookFeatured, setBookStatus } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import type { Book, BookStatus } from '@/types';

const TABS: { value: BookStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Live' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'sold', label: 'Sold' },
];

export default function AdminListingsScreen() {
  const [tab, setTab] = useState<BookStatus>('pending');
  const fetcher = useCallback(() => listBooksByStatus(tab), [tab]);
  const list = useAsyncList(fetcher);

  // Optimistic: drop/patch the row immediately, reload on failure.
  const run = async (action: () => Promise<void>, update: (items: Book[]) => Book[]) => {
    const previous = list.items;
    list.setItems(update(previous));
    try {
      await action();
    } catch (e) {
      list.setItems(previous);
      Alert.alert('Action failed', errorMessage(e));
    }
  };

  const remove = (book: Book) =>
    Alert.alert('Delete listing?', `"${book.title}" will be removed permanently.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => run(() => deleteBook(book), (xs) => xs.filter((b) => b.id !== book.id)) },
    ]);

  return (
    <Screen>
      <ScreenHeader title="Listings" back />
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(b) => b.id}
        empty={{ title: tab === 'pending' ? 'No listings waiting for review' : 'Nothing here' }}
        renderItem={(book) => (
          <ListingRow book={book} subtitle={`${book.author} · by ${book.ownerName}`}>
            {book.status === 'pending' && (
              <>
                <Button title="Approve" size="sm" icon="checkmark" onPress={() => run(() => setBookStatus(book.id, 'approved'), (xs) => xs.filter((b) => b.id !== book.id))} />
                <Button title="Reject" size="sm" variant="secondary" onPress={() => run(() => setBookStatus(book.id, 'rejected'), (xs) => xs.filter((b) => b.id !== book.id))} />
              </>
            )}
            {book.status === 'rejected' && (
              <Button title="Approve" size="sm" variant="secondary" onPress={() => run(() => setBookStatus(book.id, 'approved'), (xs) => xs.filter((b) => b.id !== book.id))} />
            )}
            {book.status === 'approved' && (
              <Button
                title={book.isFeatured ? 'Unfeature' : 'Feature'}
                size="sm"
                variant="secondary"
                icon={book.isFeatured ? 'star' : 'star-outline'}
                onPress={() =>
                  run(
                    () => setBookFeatured(book.id, !book.isFeatured),
                    (xs) => xs.map((b) => (b.id === book.id ? { ...b, isFeatured: !b.isFeatured } : b)),
                  )
                }
              />
            )}
            <Button title="Delete" size="sm" variant="ghost" icon="trash-outline" onPress={() => remove(book)} />
          </ListingRow>
        )}
      />
    </Screen>
  );
}
