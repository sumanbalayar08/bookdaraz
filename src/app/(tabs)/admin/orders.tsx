import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderCard } from '@/components/OrderCard';
import { formatDate } from '@/components/RentalCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SimpleList } from '@/components/SimpleList';
import { Text } from '@/components/Text';
import { Button, Row, ScreenHeader, TextField } from '@/components/ui';
import { locationLabel } from '@/constants/districts';
import { colors } from '@/constants/theme';
import { useAsyncList } from '@/hooks/useAsyncList';
import { formatNPR } from '@/lib/format';
import { telUrl } from '@/lib/phone';
import { getSellerPhone } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import { cancelOrder, completeOrder, confirmOrder, listOrdersByStatus, orderRef, updateOrderPayment } from '@/services/orders';
import { getUser } from '@/services/users';
import type { Order, OrderStatus } from '@/types';

const TABS: { value: OrderStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const pickupOf = (o: Order) => locationLabel({ district: o.pickupDistrict, area: o.pickupArea }, 'en');

/** Final place and time agreed with the seller. Mounted per order, so it always starts from that order's area. */
function ConfirmModal({ order, onClose, onConfirm }: { order: Order; onClose: () => void; onConfirm: (place: string, time: string) => Promise<void> }) {
  const [place, setPlace] = useState(pickupOf(order));
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    await onConfirm(place, time);
    setSaving(false);
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
            <Text className="text-xl font-bold text-gray-900">Confirm order</Text>
            <Text className="mb-5 mt-1 text-sm text-gray-500">
              {order.bookTitle} · {order.buyerName} ← {order.sellerName}
            </Text>
            <TextField label="Meeting place" value={place} onChangeText={setPlace} maxLength={120} />
            <TextField label="Meeting time" placeholder="e.g. Sat 26 Dec, 2 PM" value={time} onChangeText={setTime} maxLength={60} hint="Buyer and seller both see this in the app." />
            <Button title="Confirm and reserve book" loading={saving} disabled={!place.trim() || !time.trim()} onPress={submit} />
            <Button title="Back" variant="ghost" className="mt-2" onPress={onClose} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function OrderList({ tab }: { tab: OrderStatus }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<Order | null>(null);
  const fetcher = useCallback(() => listOrdersByStatus(tab), [tab]);
  const list = useAsyncList(fetcher);

  const act = async (order: Order, action: () => Promise<void>) => {
    setBusyId(order.id);
    try {
      await action();
      list.setItems((xs) => xs.filter((o) => o.id !== order.id));
    } catch (e) {
      Alert.alert('Action failed', errorMessage(e));
      void list.retry();
    } finally {
      setBusyId(null);
    }
  };

  // Optimistic: flip the switch immediately, undo only that change on failure.
  const savePayment = async (order: Order, patch: { paymentReceived: boolean } | { refunded: boolean }) => {
    const apply = (next: Partial<Order>) => list.setItems((xs) => xs.map((o) => (o.id === order.id ? { ...o, ...next } : o)));
    apply(patch);
    try {
      await updateOrderPayment(order.id, patch);
    } catch (e) {
      apply('refunded' in patch ? { refunded: order.refunded } : { paymentReceived: order.paymentReceived });
      Alert.alert('Could not save', errorMessage(e));
    }
  };

  const call = async (who: string, fetchPhone: () => Promise<{ phone?: string; email?: string }>) => {
    try {
      const { phone, email } = await fetchPhone();
      if (phone) await Linking.openURL(telUrl(phone));
      else Alert.alert(`No phone number for ${who}`, email ? `Email: ${email}` : undefined);
    } catch (e) {
      Alert.alert('Could not call', errorMessage(e));
    }
  };

  const confirmCancel = (o: Order) =>
    Alert.alert(
      'Cancel order?',
      `${o.buyerName}'s order for "${o.bookTitle}" will be cancelled.${o.paymentReceived ? ` Refund ${formatNPR(o.price)} to the buyer, then mark it under Cancelled.` : ''}`,
      [
        { text: 'Keep order', style: 'cancel' },
        { text: 'Cancel order', style: 'destructive', onPress: () => act(o, () => cancelOrder(o)) },
      ],
    );

  const confirmComplete = (o: Order) =>
    Alert.alert('Complete order?', `Only if the buyer has the book and you have paid ${o.sellerName}. The book will be marked sold.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Complete', onPress: () => act(o, () => completeOrder(o)) },
    ]);

  return (
    <>
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(o) => o.id}
        empty={{ title: tab === 'new' ? 'No new orders' : 'Nothing here' }}
        renderItem={(o) => (
          <OrderCard order={o} subtitle={`${o.buyerName} ← ${o.sellerName}`}>
            <View className="mt-3 border-t border-gray-100 pt-2">
              <Row label="Order no." value={orderRef(o.id)} />
              <Row label="Ordered" value={formatDate(o.createdAt)} />
              <Row label="Pickup area" value={pickupOf(o) || 'Not chosen yet'} />
              {!!o.meetingPlace && <Row label="Meeting" value={`${o.meetingPlace} · ${o.meetingTime ?? ''}`} bold />}
            </View>
            {(o.status === 'new' || (o.status === 'cancelled' && o.paymentReceived)) && (
              <View className="mt-1 flex-row items-center justify-between">
                <Text className="text-sm text-gray-700">{o.status === 'new' ? 'Payment received' : 'Refunded to buyer'}</Text>
                <Switch
                  accessibilityLabel={o.status === 'new' ? 'Payment received' : 'Refunded to buyer'}
                  value={o.status === 'new' ? !!o.paymentReceived : !!o.refunded}
                  onValueChange={(v) => savePayment(o, o.status === 'new' ? { paymentReceived: v } : { refunded: v })}
                  trackColor={{ true: colors.primary }}
                />
              </View>
            )}
            <View className="mt-3 flex-row gap-2">
              <Button title="Call buyer" size="sm" icon="call-outline" variant="secondary" className="flex-1" onPress={() => call(o.buyerName, async () => (await getUser(o.buyerId)) ?? {})} />
              <Button title="Call seller" size="sm" icon="call-outline" variant="secondary" className="flex-1" onPress={() => call(o.sellerName, async () => ({ phone: await getSellerPhone(o.bookId) }))} />
            </View>
            {o.status === 'new' && (
              <Button
                title={o.paymentReceived ? 'Set place and confirm' : 'Waiting for payment'}
                size="sm"
                className="mt-2"
                disabled={!o.paymentReceived}
                loading={busyId === o.id}
                onPress={() => setConfirming(o)}
              />
            )}
            {o.status === 'confirmed' && <Button title="Complete order" size="sm" icon="checkmark" className="mt-2" loading={busyId === o.id} onPress={() => confirmComplete(o)} />}
            {(o.status === 'new' || o.status === 'confirmed') && (
              <Button title="Cancel order" size="sm" variant="ghost" className="mt-1" disabled={busyId === o.id} onPress={() => confirmCancel(o)} />
            )}
          </OrderCard>
        )}
      />
      {confirming && (
        <ConfirmModal
          key={confirming.id}
          order={confirming}
          onClose={() => setConfirming(null)}
          onConfirm={async (place, time) => {
            await act(confirming, () => confirmOrder(confirming, place, time));
            setConfirming(null);
          }}
        />
      )}
    </>
  );
}

export default function AdminOrdersScreen() {
  const [tab, setTab] = useState<OrderStatus>('new');
  return (
    <Screen>
      <ScreenHeader title="Orders" back />
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <OrderList key={tab} tab={tab} />
    </Screen>
  );
}
