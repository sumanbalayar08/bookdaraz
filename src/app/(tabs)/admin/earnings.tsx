import { useCallback, useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useAsyncList } from '@/hooks/useAsyncList';
import { formatNPR } from '@/lib/format';
import { listRentalsByStatus } from '@/services/rentals';
import type { Rental } from '@/types';

interface MonthRow {
  key: string; // YYYY-MM
  label: string;
  returns: number;
  lateReturns: number;
  penalty: number;
  appShare: number;
  ownerShare: number;
  rentFees: number;
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Groups returned rentals by return month. Rent fees are counted only where admin marked them received. */
function summarize(rentals: Rental[]): MonthRow[] {
  const map = new Map<string, MonthRow>();
  for (const r of rentals) {
    const d = (r.returnedAt ?? r.createdAt)?.toDate();
    if (!d) continue;
    const key = monthKey(d);
    const row =
      map.get(key) ??
      ({
        key,
        label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
        returns: 0,
        lateReturns: 0,
        penalty: 0,
        appShare: 0,
        ownerShare: 0,
        rentFees: 0,
      } satisfies MonthRow);
    row.returns += 1;
    if ((r.lateDays ?? 0) > 0) row.lateReturns += 1;
    row.penalty += r.penaltyTotal ?? 0;
    row.appShare += r.appShare ?? 0;
    row.ownerShare += r.ownerShare ?? 0;
    if (r.rentFeeReceived) row.rentFees += r.rentFee;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <View className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
      <View style={{ width: `${pct}%`, backgroundColor: colors.primary }} className="h-2 rounded-full" />
    </View>
  );
}

export default function EarningsScreen() {
  const list = useAsyncList(useCallback(() => listRentalsByStatus('returned', 500), []));
  const months = useMemo(() => summarize(list.items), [list.items]);
  const totals = useMemo(
    () => months.reduce((t, m) => ({ penalty: t.penalty + m.penalty, app: t.app + m.appShare, owner: t.owner + m.ownerShare, fees: t.fees + m.rentFees }), { penalty: 0, app: 0, owner: 0, fees: 0 }),
    [months],
  );
  const maxApp = Math.max(0, ...months.map((m) => m.appShare));

  return (
    <Screen>
      <ScreenHeader title="Earnings report" back />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} />}>
        {list.loading ? (
          <View className="gap-3">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </View>
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.retry} />
        ) : months.length === 0 ? (
          <EmptyState icon="stats-chart-outline" title="No returned rentals yet" message="Earnings appear here after rentals are marked returned." />
        ) : (
          <>
            <View className="rounded-2xl bg-primary-700 p-5">
              <Text className="text-xs font-semibold uppercase tracking-wider text-primary-100">App income (all time)</Text>
              <Text className="mt-1 text-3xl font-extrabold text-white">{formatNPR(totals.app)}</Text>
              <Text className="mt-1 text-xs text-primary-100">70% of late-return penalties</Text>
              <View className="mt-4 flex-row flex-wrap gap-x-5 gap-y-2">
                <View>
                  <Text className="text-[11px] text-primary-100">Total penalty</Text>
                  <Text className="text-sm font-bold text-white">{formatNPR(totals.penalty)}</Text>
                </View>
                <View>
                  <Text className="text-[11px] text-primary-100">Owners (30%)</Text>
                  <Text className="text-sm font-bold text-white">{formatNPR(totals.owner)}</Text>
                </View>
                <View>
                  <Text className="text-[11px] text-primary-100">Rent fees received</Text>
                  <Text className="text-sm font-bold text-white">{formatNPR(totals.fees)}</Text>
                </View>
              </View>
            </View>

            <Text className="mb-3 mt-7 text-[17px] font-extrabold text-gray-900">By month</Text>
            {months.map((m) => (
              <View key={m.key} className="mb-3 rounded-2xl border border-gray-100 bg-white p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="mr-3 flex-1 text-[15px] font-bold text-gray-900" numberOfLines={1}>
                    {m.label}
                  </Text>
                  <Text className="text-[15px] font-extrabold text-primary-700">{formatNPR(m.appShare)}</Text>
                </View>
                <Bar value={m.appShare} max={maxApp} />
                <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                  <Text className="text-xs text-gray-500">
                    Returns: <Text className="font-semibold text-gray-800">{m.returns}</Text>
                  </Text>
                  <Text className="text-xs text-gray-500">
                    Late: <Text className="font-semibold text-gray-800">{m.lateReturns}</Text>
                  </Text>
                  <Text className="text-xs text-gray-500">
                    Penalty: <Text className="font-semibold text-gray-800">{formatNPR(m.penalty)}</Text>
                  </Text>
                  <Text className="text-xs text-gray-500">
                    Owners: <Text className="font-semibold text-gray-800">{formatNPR(m.ownerShare)}</Text>
                  </Text>
                  <Text className="text-xs text-gray-500">
                    Rent fees: <Text className="font-semibold text-gray-800">{formatNPR(m.rentFees)}</Text>
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
