import { Timestamp } from 'firebase/firestore';
import { Switch, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { Rental, RentalPayments } from '@/types';

import { Text } from './Text';

interface Props {
  rental: Rental;
  onChange: (patch: RentalPayments) => void;
}

function ToggleRow({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text className="mr-3 flex-1 text-sm text-gray-700">{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.primary }} />
    </View>
  );
}

/** Admin-only: record offline payments on a rental (admin area is English). */
export function PaymentControls({ rental: r, onChange }: Props) {
  const returned = r.status === 'returned';
  return (
    <View className="mt-3 rounded-xl bg-gray-50 px-3 py-2">
      <Text className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500">Record payments (offline)</Text>
      <ToggleRow label="Rent fee received" value={!!r.rentFeeReceived} onValueChange={(v) => onChange({ rentFeeReceived: v })} />
      <ToggleRow label="Deposit received" value={!!r.depositReceived} onValueChange={(v) => onChange({ depositReceived: v })} />
      {returned && (r.refundAmount ?? 0) > 0 && (
        <ToggleRow
          label="Deposit refunded to renter"
          value={!!r.depositRefundedAt}
          onValueChange={(v) => onChange({ depositRefundedAt: v ? Timestamp.now() : null })}
        />
      )}
      {returned && (r.extraDue ?? 0) > 0 && (
        <ToggleRow label="Extra penalty collected" value={!!r.extraDueCollected} onValueChange={(v) => onChange({ extraDueCollected: v })} />
      )}
    </View>
  );
}
