import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import { OrderCard } from '@/components/OrderCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SimpleList } from '@/components/SimpleList';
import { Text } from '@/components/Text';
import { ScreenHeader } from '@/components/ui';
import { useAsyncList } from '@/hooks/useAsyncList';
import { useProfile } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { listMyPurchases, listMySales } from '@/services/orders';
import type { Order } from '@/types';

type Tab = 'buying' | 'selling';

function OrderList({ tab }: { tab: Tab }) {
  const t = useT();
  const profile = useProfile();
  const buying = tab === 'buying';
  const fetcher = useCallback(() => (buying ? listMyPurchases(profile.id) : listMySales(profile.id)), [buying, profile.id]);
  const list = useAsyncList<Order>(fetcher);

  const hint = (o: Order) => {
    if (o.status === 'confirmed') return [o.meetingPlace, o.meetingTime].filter(Boolean).join(' · ');
    return buying && o.status === 'new' && !o.pickupArea ? t('order.chooseArea') : '';
  };

  return (
    <SimpleList
      {...list}
      onRefresh={list.refresh}
      onRetry={list.retry}
      keyExtractor={(o) => o.id}
      empty={buying ? { title: t('order.emptyBuy'), message: t('order.emptyBuyBody') } : { title: t('order.emptySell'), message: t('order.emptySellBody') }}
      renderItem={(o) => (
        <OrderCard
          order={o}
          subtitle={buying ? t('order.from', { name: o.sellerName }) : t('order.boughtBy', { name: o.buyerName })}
          onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })}>
          {!!hint(o) && <Text className="mt-2 text-xs font-semibold text-amber-700">{hint(o)}</Text>}
        </OrderCard>
      )}
    />
  );
}

export default function MyOrdersScreen() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('buying');
  return (
    <Screen>
      <ScreenHeader title={t('profile.orders')} back />
      <Segmented
        options={[
          { value: 'buying', label: t('order.buying') },
          { value: 'selling', label: t('order.selling') },
        ]}
        value={tab}
        onChange={setTab}
      />
      {/* Keyed so each tab loads fresh instead of showing the other tab's orders. */}
      <OrderList key={tab} tab={tab} />
    </Screen>
  );
}
