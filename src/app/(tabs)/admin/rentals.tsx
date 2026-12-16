import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { PaymentControls } from '@/components/PaymentControls';
import { RentalCard } from '@/components/RentalCard';
import { ReturnRentalModal } from '@/components/ReturnRentalModal';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SimpleList } from '@/components/SimpleList';
import { Button, ScreenHeader } from '@/components/ui';
import { useAsyncList } from '@/hooks/useAsyncList';
import { calculatePenalty } from '@/lib/penalty';
import { errorMessage } from '@/services/firestore';
import { approveRental, listRentalsByStatus, markRentalReturned, rejectRental, updateRentalPayments } from '@/services/rentals';
import type { Rental, RentalPayments, RentalStatus } from '@/types';

const TABS: { value: RentalStatus; label: string }[] = [
  { value: 'requested', label: 'Requests' },
  { value: 'active', label: 'Active' },
  { value: 'returned', label: 'Returned' },
  { value: 'rejected', label: 'Rejected' },
];

export default function AdminRentalsScreen() {
  const [tab, setTab] = useState<RentalStatus>('requested');
  const [returning, setReturning] = useState<Rental | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fetcher = useCallback(() => listRentalsByStatus(tab), [tab]);
  const list = useAsyncList(fetcher);

  const act = async (rental: Rental, action: () => Promise<void>) => {
    setBusyId(rental.id);
    try {
      await action();
      list.setItems((xs) => xs.filter((r) => r.id !== rental.id));
    } catch (e) {
      Alert.alert('Action failed', errorMessage(e));
      void list.retry();
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = (r: Rental) =>
    Alert.alert('Reject request?', `${r.renterName}'s request for "${r.bookTitle}" will be rejected.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: () => act(r, () => rejectRental(r.id)) },
    ]);

  // Optimistic: flip the switch immediately, roll back on failure.
  const savePayments = async (r: Rental, patch: RentalPayments) => {
    const previous = list.items;
    list.setItems((xs) => xs.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
    try {
      await updateRentalPayments(r.id, patch);
    } catch (e) {
      list.setItems(previous);
      Alert.alert('Could not save', errorMessage(e));
    }
  };

  const confirmReturn = async (r: Rental, returnedAt: Date) => {
    if (!r.dueDate) return;
    const penalty = calculatePenalty({ dueDate: r.dueDate.toDate(), returnedAt, salePrice: r.salePrice, deposit: r.depositAmount });
    await act(r, () => markRentalReturned(r, returnedAt, penalty));
    setReturning(null);
  };

  return (
    <Screen>
      <ScreenHeader title="Rentals" back />
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(r) => r.id}
        empty={{ title: tab === 'requested' ? 'No pending requests' : 'Nothing here' }}
        renderItem={(r) => (
          <RentalCard rental={r}>
            {r.status === 'requested' && (
              <>
                <Button title="Approve" size="sm" icon="checkmark" className="mt-3" loading={busyId === r.id} onPress={() => act(r, () => approveRental(r))} />
                <Button title="Reject" size="sm" variant="ghost" className="mt-1" onPress={() => confirmReject(r)} />
              </>
            )}
            {(r.status === 'active' || r.status === 'returned') && <PaymentControls rental={r} onChange={(patch) => savePayments(r, patch)} />}
            {r.status === 'active' && <Button title="Mark returned" size="sm" icon="return-down-back-outline" className="mt-3" onPress={() => setReturning(r)} />}
          </RentalCard>
        )}
      />
      <ReturnRentalModal rental={returning} onClose={() => setReturning(null)} onConfirm={confirmReturn} />
    </Screen>
  );
}
