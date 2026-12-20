import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ORDER_STATUS } from '@/constants/labels';
import { useT } from '@/i18n';
import { formatNPR } from '@/lib/format';
import type { Order } from '@/types';

import { BookPlaceholder } from './svg';
import { Text } from './Text';
import { Badge } from './ui';

/** Cover, title, price and status of an order. */
export function OrderCard({ order: o, subtitle, onPress, children }: { order: Order; subtitle: string; onPress?: () => void; children?: ReactNode }) {
  const t = useT();
  const status = ORDER_STATUS[o.status];
  return (
    <View className="mb-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm shadow-black/5">
      <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} className="flex-row active:opacity-70">
        <View className="h-20 w-14 overflow-hidden rounded-md bg-gray-100">
          {o.bookImage ? <Image source={{ uri: o.bookImage }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <BookPlaceholder />}
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-sm font-semibold text-gray-900" numberOfLines={2}>
            {o.bookTitle}
          </Text>
          <Text className="mt-0.5 text-xs text-gray-500" numberOfLines={1}>
            {subtitle}
          </Text>
          <View className="mt-1.5 flex-row items-center gap-2">
            <Text className="text-sm font-bold text-primary-700">{formatNPR(o.price)}</Text>
            <Badge label={t(status.key)} tone={status.tone} />
          </View>
        </View>
      </Pressable>
      {children}
    </View>
  );
}
