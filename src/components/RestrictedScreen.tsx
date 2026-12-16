import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';

import { Button } from './ui';
import { Text } from '@/components/Text';

/** Shown after a blocked/suspended user is signed out. */
export function RestrictedScreen() {
  const t = useT();
  const { restriction, clearRestriction } = useAuth();
  const blocked = restriction === 'blocked';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View className="flex-1 items-center justify-center px-8">
        <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-red-50">
          <Ionicons name={blocked ? 'ban-outline' : 'pause-circle-outline'} size={40} color="#DC2626" />
        </View>
        <Text className="text-center text-xl font-bold text-gray-900">
          {blocked ? t('restricted.blocked') : t('restricted.suspended')}
        </Text>
        <Text className="mt-2 text-center text-sm leading-5 text-gray-500">
          {t('restricted.body')}
        </Text>
        <Button title={t('common.ok')} className="mt-8 w-full max-w-xs" onPress={clearRestriction} />
      </View>
    </SafeAreaView>
  );
}
