import { useCallback } from 'react';

import { RentalCard } from '@/components/RentalCard';
import { Screen } from '@/components/Screen';
import { SimpleList } from '@/components/SimpleList';
import { ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useAsyncList } from '@/hooks/useAsyncList';
import { useT } from '@/i18n';
import { listMyActiveRentals } from '@/services/rentals';

export default function RentedBooksScreen() {
  const t = useT();
  const profile = useProfile();
  const fetcher = useCallback(() => listMyActiveRentals(profile.id), [profile.id]);
  const list = useAsyncList(fetcher);

  return (
    <Screen>
      <ScreenHeader title={t('profile.rented')} back />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(r) => r.id}
        empty={{ title: t('rented.empty'), message: t('rented.emptyBody') }}
        renderItem={(r) => <RentalCard rental={r} viewerId={profile.id} />}
      />
    </Screen>
  );
}
