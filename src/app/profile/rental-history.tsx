import { useCallback } from 'react';

import { RentalCard } from '@/components/RentalCard';
import { Screen } from '@/components/Screen';
import { SimpleList } from '@/components/SimpleList';
import { ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useAsyncList } from '@/hooks/useAsyncList';
import { useT } from '@/i18n';
import { listRentalHistory } from '@/services/rentals';

export default function RentalHistoryScreen() {
  const t = useT();
  const profile = useProfile();
  const fetcher = useCallback(() => listRentalHistory(profile.id), [profile.id]);
  const list = useAsyncList(fetcher);

  return (
    <Screen>
      <ScreenHeader title={t('profile.history')} back />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(r) => r.id}
        empty={{ title: t('history.empty'), message: t('history.emptyBody') }}
        renderItem={(r) => <RentalCard rental={r} viewerId={profile.id} />}
      />
    </Screen>
  );
}
