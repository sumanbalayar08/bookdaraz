import { useCallback, useState } from 'react';

import { ListingRow } from '@/components/ListingRow';
import { RentalCard } from '@/components/RentalCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SimpleList } from '@/components/SimpleList';
import { ScreenHeader } from '@/components/ui';
import { useAsyncList } from '@/hooks/useAsyncList';
import { listBooksByStatus, listRecentBooks } from '@/services/books';
import { listRecentRentals } from '@/services/rentals';
import type { Book, Rental } from '@/types';

type Tab = 'listed' | 'sold' | 'rentals';
type Item = { kind: 'book'; book: Book } | { kind: 'rental'; rental: Rental };

const TABS: { value: Tab; label: string }[] = [
  { value: 'listed', label: 'Recently listed' },
  { value: 'sold', label: 'Recently sold' },
  { value: 'rentals', label: 'Recent rentals' },
];

export default function AdminActivityScreen() {
  const [tab, setTab] = useState<Tab>('listed');
  const fetcher = useCallback(async (): Promise<Item[]> => {
    if (tab === 'rentals') return (await listRecentRentals(30)).map((rental) => ({ kind: 'rental', rental }));
    const books = tab === 'sold' ? await listBooksByStatus('sold', 'updatedAt') : await listRecentBooks(30);
    return books.map((book) => ({ kind: 'book', book }));
  }, [tab]);
  const list = useAsyncList(fetcher);

  return (
    <Screen>
      <ScreenHeader title="Activity" back />
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(i) => (i.kind === 'book' ? `b-${i.book.id}` : `r-${i.rental.id}`)}
        empty={{ title: 'No activity yet' }}
        renderItem={(i) => (i.kind === 'book' ? <ListingRow book={i.book} subtitle={`by ${i.book.ownerName}`} /> : <RentalCard rental={i.rental} />)}
      />
    </Screen>
  );
}
