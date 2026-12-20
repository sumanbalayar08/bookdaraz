import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Badge, ErrorState, ScreenHeader, Skeleton } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useNewOrderCount } from '@/hooks/useNewOrderCount';
import { formatNPR } from '@/lib/format';
import { errorMessage } from '@/services/firestore';
import { fetchAdminStats, type AdminStats } from '@/services/stats';
import { Text } from '@/components/Text';

type IconName = ComponentProps<typeof Ionicons>['name'];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-[45%] flex-1 rounded-xl bg-gray-50 p-4">
      <Text className="text-xs font-medium text-gray-500">{label}</Text>
      <Text className="mt-1 text-xl font-extrabold text-gray-900" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function Tile({ icon, label, href, badge }: { icon: IconName; label: string; href: Href; badge?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(href)}
      className="min-w-[45%] flex-1 flex-row items-center rounded-xl border border-gray-200 p-4 active:bg-gray-50">
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text className="ml-3 text-base font-semibold text-gray-900">{label}</Text>
      {badge && (
        <View className="ml-2">
          <Badge label={badge} tone="amber" />
        </View>
      )}
    </Pressable>
  );
}

export default function AdminHomeScreen() {
  const newOrders = useNewOrderCount(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setStats(await fetchAdminStats());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.primary}
          />
        }>
        <ScreenHeader title="Admin" />
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !stats ? (
          <View className="flex-row flex-wrap gap-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-20 min-w-[45%] flex-1 rounded-xl" />
            ))}
          </View>
        ) : (
          <View className="flex-row flex-wrap gap-3">
            <Stat label="Total users" value={String(stats.totalUsers)} />
            <Stat label="Total listings" value={String(stats.totalListings)} />
            <Stat label="Active rentals" value={String(stats.activeRentals)} />
            <Stat label="Penalty collected" value={formatNPR(stats.totalPenalty)} />
            <Stat label="App share (70%)" value={formatNPR(stats.appShareTotal)} />
          </View>
        )}

        <Text className="mb-3 mt-8 text-base font-bold text-gray-900">Manage</Text>
        <View className="flex-row flex-wrap gap-3">
          <Tile icon="bag-handle-outline" label="Orders" href="/admin/orders" badge={newOrders ? `${newOrders} new` : undefined} />
          <Tile icon="library-outline" label="Listings" href="/admin/listings" />
          <Tile icon="swap-horizontal-outline" label="Rentals" href="/admin/rentals" />
          <Tile icon="people-outline" label="Users" href="/admin/users" />
          <Tile icon="images-outline" label="Banners" href="/admin/banners" />
          <Tile icon="pulse-outline" label="Activity" href="/admin/activity" />
          <Tile icon="stats-chart-outline" label="Earnings" href="/admin/earnings" />
          <Tile icon="settings-outline" label="Settings" href="/admin/settings" />
        </View>
      </ScrollView>
    </Screen>
  );
}
