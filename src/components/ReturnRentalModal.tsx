import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatNPR } from '@/lib/format';
import { calculatePenalty } from '@/lib/penalty';
import type { Rental } from '@/types';

import { formatDate } from './RentalCard';
import { Button, Row } from './ui';
import { Text } from '@/components/Text';

/** Calendar date `picked` at the same time-of-day as `due`, so late days are whole calendar days. */
function alignToDueTime(picked: Date, due: Date): Date {
  const d = new Date(picked);
  d.setHours(due.getHours(), due.getMinutes(), due.getSeconds(), due.getMilliseconds());
  return d;
}

interface Props {
  rental: Rental | null;
  onClose: () => void;
  onConfirm: (rental: Rental, returnedAt: Date) => Promise<void>;
}

export function ReturnRentalModal({ rental, onClose, onConfirm }: Props) {
  const [picked, setPicked] = useState(() => new Date());
  const [saving, setSaving] = useState(false);

  const due = rental?.dueDate?.toDate();
  const start = rental?.startDate?.toDate();
  const returnedAt = due ? alignToDueTime(picked, due) : picked;

  const result = useMemo(
    () =>
      rental && due
        ? calculatePenalty({ dueDate: due, returnedAt, salePrice: rental.salePrice, deposit: rental.depositAmount })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- returnedAt derives from picked + due
    [rental, picked],
  );

  const openAndroidPicker = () =>
    DateTimePickerAndroid.open({
      value: picked,
      mode: 'date',
      minimumDate: start,
      maximumDate: new Date(),
      onValueChange: (_e, d) => setPicked(d),
    });

  const confirm = async () => {
    if (!rental) return;
    setSaving(true);
    try {
      await onConfirm(rental, returnedAt);
      setPicked(new Date());
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={!!rental} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        {rental && result && (
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Text className="text-xl font-bold text-gray-900">Mark as returned</Text>
            <Text className="mt-1 text-sm text-gray-500" numberOfLines={2}>
              {rental.bookTitle} · {rental.renterName}
            </Text>

            <View className="mt-5 rounded-xl bg-gray-50 p-4">
              <Row label="Started" value={formatDate(rental.startDate)} />
              <Row label="Due" value={formatDate(rental.dueDate)} />
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-sm text-gray-500">Returned on</Text>
                {Platform.OS === 'ios' ? (
                  <DateTimePicker value={picked} mode="date" display="compact" minimumDate={start} maximumDate={new Date()} onValueChange={(_e, d) => setPicked(d)} />
                ) : (
                  <Pressable onPress={openAndroidPicker} className="rounded-lg border border-gray-300 px-3 py-2 active:bg-gray-100">
                    <Text className="text-sm font-semibold text-gray-900">{picked.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <Text className="mb-2 mt-6 text-base font-bold text-gray-900">Penalty breakdown</Text>
            <View className="rounded-xl border border-gray-200 p-4">
              <Row label="Late days" value={String(result.lateDays)} />
              <Row label="Penalty (10% of price × days)" value={formatNPR(result.penaltyTotal)} bold />
              <Row label="Deposit held" value={formatNPR(rental.depositAmount)} />
              <Row label="Deducted from deposit" value={formatNPR(result.deductedFromDeposit)} />
              <Row label="Refund to renter" value={formatNPR(result.refundAmount)} bold />
              {result.extraDue > 0 && <Row label="Extra due from renter" value={formatNPR(result.extraDue)} bold />}
              <View className="my-2 h-px bg-gray-100" />
              <Row label="App share (70%)" value={formatNPR(result.appShare)} />
              <Row label="Owner share (30%)" value={formatNPR(result.ownerShare)} />
            </View>
            {result.lateDays === 0 && <Text className="mt-2 text-sm text-green-700">Returned on time. Full deposit is refunded.</Text>}

            <Button title="Confirm return" className="mt-6" loading={saving} onPress={confirm} />
            <Button title="Cancel" variant="ghost" className="mt-2" onPress={onClose} />
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}
