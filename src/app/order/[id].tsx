import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { OrderCard } from '@/components/OrderCard';
import { PickupForm } from '@/components/PickupForm';
import { Screen } from '@/components/Screen';
import { SupportContact } from '@/components/SupportContact';
import { Button, EmptyState, ErrorState, InfoNotice, LoadingView, Row, ScreenHeader } from '@/components/ui';
import { locationLabel } from '@/constants/districts';
import { useProfile } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n';
import { formatNPR } from '@/lib/format';
import { getBook } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import { cancelMyOrder, orderRef, subscribeOrder } from '@/services/orders';
import type { Order } from '@/types';

type State = { order: Order | null; error: string | null; loading: boolean };

/**
 * One order, live. Buyer: choose pickup area → then BookDaraz contact → then the confirmed place and time.
 * Seller: the confirmed place and time.
 */
export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lang, t } = useLanguage();
  const profile = useProfile();
  const [{ order, error, loading }, setState] = useState<State>({ order: null, error: null, loading: true });
  const [nonce, setNonce] = useState(0);
  const [defaults, setDefaults] = useState<{ district?: string; area?: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(
    () =>
      subscribeOrder(
        id,
        (o) => setState({ order: o, error: null, loading: false }),
        (e) => setState({ order: null, error: errorMessage(e), loading: false }),
      ),
    [id, nonce],
  );

  const isBuyer = order?.buyerId === profile.id;
  const hasPickup = !!order?.pickupArea;
  const choosing = isBuyer && order?.status === 'new' && (!hasPickup || editing);

  // Suggest the book's own area as the meeting area.
  const suggestFor = choosing && !hasPickup ? order?.bookId : undefined;
  useEffect(() => {
    if (!suggestFor) return;
    getBook(suggestFor)
      .then((b) => setDefaults({ district: b?.district, area: b?.area }))
      .catch(() => setDefaults({}));
  }, [suggestFor]);

  if (loading) return <LoadingView />;
  if (error || !order) {
    return (
      <Screen>
        <ScreenHeader title={t('order.title')} back />
        {error ? <ErrorState message={error} onRetry={() => setNonce((n) => n + 1)} /> : <EmptyState icon="alert-circle-outline" title={t('order.emptyBuy')} />}
      </Screen>
    );
  }

  const ref = orderRef(order.id);
  const pickup = locationLabel({ district: order.pickupDistrict, area: order.pickupArea }, lang);
  const active = order.status === 'new' || order.status === 'confirmed';

  const confirmCancel = () =>
    Alert.alert(t('order.cancelQ'), t('order.cancelBody'), [
      { text: t('order.keep'), style: 'cancel' },
      {
        text: t('order.cancel'),
        style: 'destructive',
        onPress: () => {
          setCancelling(true);
          cancelMyOrder(order.id)
            .catch((e) => Alert.alert(t('order.cancelFail'), errorMessage(e)))
            .finally(() => setCancelling(false));
        },
      },
    ]);

  const notice =
    order.status === 'confirmed'
      ? t(isBuyer ? 'order.confirmedBuyer' : 'order.confirmedSeller')
      : order.status === 'new' && !choosing
        ? t(order.paymentReceived ? 'order.waiting' : 'order.payNote')
        : null;

  return (
    <Screen>
      <ScreenHeader title={t('order.title')} back />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <OrderCard
            order={order}
            subtitle={isBuyer ? t('order.from', { name: order.sellerName }) : t('order.boughtBy', { name: order.buyerName })}
            onPress={() => router.push({ pathname: '/book/[id]', params: { id: order.bookId } })}
          />
          {isBuyer && order.status === 'new' && !hasPickup && <InfoNotice text={t('order.placed')} icon="checkmark-circle-outline" />}

          {choosing ? (
            // Wait for the suggestion so it doesn't overwrite what the buyer types.
            (hasPickup || defaults) && <PickupForm order={order} defaults={defaults ?? {}} onSaved={() => setEditing(false)} />
          ) : (
            <View className="rounded-2xl border border-gray-100 px-4 py-2">
              <Row label={t('order.ref')} value={ref} />
              {order.meetingPlace ? (
                <>
                  <Row label={t('order.place')} value={order.meetingPlace} bold />
                  <Row label={t('order.time')} value={order.meetingTime ?? ''} bold />
                </>
              ) : (
                !!pickup && <Row label={t('order.pickupArea')} value={pickup} />
              )}
              {isBuyer && (active || order.paymentReceived) && <Row label={t('order.payment')} value={t(order.paymentReceived ? 'order.paid' : 'order.unpaid')} />}
              {isBuyer && order.status === 'cancelled' && order.paymentReceived && (
                <Row label={t('order.refund')} value={t(order.refunded ? 'order.refunded' : 'order.unpaid')} />
              )}
            </View>
          )}

          {notice && (
            <View className="mt-4">
              <InfoNotice text={notice} />
            </View>
          )}

          {/* Contact appears only after the pickup area is saved. */}
          {!choosing && (
            <SupportContact
              message={
                isBuyer && order.status === 'new'
                  ? t('order.whatsappMsg', { title: order.bookTitle, price: formatNPR(order.price), ref, place: pickup })
                  : t('order.whatsappAbout', { title: order.bookTitle, ref })
              }
            />
          )}

          {isBuyer && order.status === 'new' && (
            <View className="mt-6">
              {!choosing && <Button title={t('order.changePickup')} icon="location-outline" variant="ghost" size="sm" onPress={() => setEditing(true)} />}
              {!order.paymentReceived && <Button title={t('order.cancel')} variant="ghost" size="sm" className="mt-1" loading={cancelling} onPress={confirmCancel} />}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
