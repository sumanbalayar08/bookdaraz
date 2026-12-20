import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONTS } from '@/components/Text';
import { colors } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useNewOrderCount } from '@/hooks/useNewOrderCount';
import { useT } from '@/i18n';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Tab icon with a soft pill behind it when active. */
function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return (
      <View className="h-8 w-14 items-center justify-center rounded-full" style={{ backgroundColor: focused ? '#F0FDFA' : 'transparent' }}>
        <Ionicons name={focused ? focusedName : name} color={typeof color === 'string' ? color : undefined} size={22} />
      </View>
    );
  }
  return TabIcon;
}

/** Centre "Sell" action: filled circle so listing a book is one obvious tap. */
function SellIcon({ focused }: { color: ColorValue; size: number; focused: boolean }) {
  return (
    // Same 32px box as the other tab icons so it lines up with them and its label.
    <View className="h-8 w-14 items-center justify-center">
      <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: focused ? '#115E59' : '#0F766E', elevation: 2 }}>
        <Ionicons name="add" size={20} color="#fff" />
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const t = useT();
  const { isAdmin } = useAuth();
  const newOrders = useNewOrderCount(isAdmin);
  // Size the bar from the real bottom inset (home indicator / Android gesture bar) instead of per-OS guesses.
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: '#F1F5F9',
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
        },
        tabBarLabelStyle: { fontSize: 11, fontFamily: FONTS.semibold, marginTop: 2 },
        lazy: true,
      }}>
      <Tabs.Screen name="index" options={{ title: t('tab.home'), tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="buy" options={{ title: t('tab.browse'), tabBarIcon: tabIcon('search-outline', 'search') }} />
      <Tabs.Screen name="sell" options={{ title: t('tab.sell'), tabBarIcon: SellIcon }} />
      <Tabs.Screen name="rent" options={{ title: t('tab.rent'), tabBarIcon: tabIcon('time-outline', 'time') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.profile'), tabBarIcon: tabIcon('person-outline', 'person') }} />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          href: isAdmin ? undefined : null,
          tabBarBadge: newOrders || undefined,
          tabBarIcon: tabIcon('shield-checkmark-outline', 'shield-checkmark'),
        }}
      />
    </Tabs>
  );
}
