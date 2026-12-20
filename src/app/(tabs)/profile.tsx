import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Screen } from '@/components/Screen';
import { Badge, ScreenHeader } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useAuth, useProfile } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { Text } from '@/components/Text';

type IconName = ComponentProps<typeof Ionicons>['name'];

function MenuItem({ icon, label, href, onPress, danger }: { icon: IconName; label: string; href?: Href; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress ?? (() => href && router.push(href))}
      className="flex-row items-center border-b border-gray-100 px-1 py-4 active:bg-gray-50">
      <Ionicons name={icon} size={22} color={danger ? colors.danger : colors.text} />
      <Text className={`ml-3 flex-1 text-base ${danger ? 'text-red-600' : 'text-gray-900'}`}>{label}</Text>
      {!danger && <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const t = useT();
  const profile = useProfile();
  const { signOut, isAdmin } = useAuth();

  const logout = () =>
    Alert.alert(t('profile.logoutQ'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScreenHeader title={t('profile.title')} />
        <View className="flex-row items-center rounded-xl bg-gray-50 p-4">
          <Avatar uri={profile.photoURL} name={profile.name} />
          <View className="ml-4 flex-1">
            <Text className="text-lg font-bold text-gray-900" numberOfLines={1}>
              {profile.name}
            </Text>
            <Text className="text-sm text-gray-500" numberOfLines={1}>
              {profile.email}
            </Text>
            {profile.phone && <Text className="text-sm text-gray-500">{profile.phone}</Text>}
            {isAdmin && (
              <View className="mt-1">
                <Badge label={t('profile.admin')} tone="teal" />
              </View>
            )}
          </View>
        </View>

        <View className="mt-4">
          <MenuItem icon="bag-handle-outline" label={t('profile.orders')} href="/profile/orders" />
          <MenuItem icon="library-outline" label={t('profile.listed')} href="/profile/listed" />
          <MenuItem icon="book-outline" label={t('profile.rented')} href="/profile/rented" />
          <MenuItem icon="pricetag-outline" label={t('profile.sold')} href="/profile/sold" />
          <MenuItem icon="time-outline" label={t('profile.history')} href="/profile/rental-history" />
          <View className="flex-row items-center border-b border-gray-100 px-1 py-3">
            <Ionicons name="language-outline" size={22} color={colors.text} />
            <Text className="ml-3 flex-1 text-base text-gray-900">{t('profile.language')}</Text>
            <LanguageToggle />
          </View>
          <MenuItem icon="settings-outline" label={t('profile.settings')} href="/profile/settings" />
          <MenuItem icon="chatbubbles-outline" label={t('profile.contact')} href="/profile/contact" />
          <MenuItem icon="log-out-outline" label={t('profile.logout')} onPress={logout} danger />
        </View>
      </ScrollView>
    </Screen>
  );
}
