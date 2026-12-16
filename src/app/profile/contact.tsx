import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { WhatsAppIcon } from '@/components/svg';
import { Text } from '@/components/Text';
import { EmptyState, LoadingView, ScreenHeader } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useT } from '@/i18n';
import { telUrl, whatsappUrl } from '@/lib/phone';
import { getAppSettings } from '@/services/settings';
import type { AppSettings } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

function Option({ icon, title, subtitle, onPress, tint }: { icon: ReactNode; title: string; subtitle: string; onPress: () => void; tint: string }) {
  return (
    <Pressable onPress={onPress} className="mb-3 flex-row items-center rounded-2xl border border-gray-100 bg-white p-4 active:bg-gray-50">
      <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: tint }}>
        {icon}
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[15px] font-bold text-gray-900">{title}</Text>
        <Text className="text-xs text-gray-500">{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
    </Pressable>
  );
}

const ion = (name: IconName, color: string) => <Ionicons name={name} size={22} color={color} />;

export default function ContactScreen() {
  const t = useT();
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    getAppSettings(true)
      .then(setSettings)
      .catch(() => setSettings({}));
  }, []);

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t('common.cannotOpen')));

  if (!settings) return <LoadingView />;
  const none = !settings.supportPhone && !settings.supportWhatsapp && !settings.supportEmail;

  return (
    <Screen>
      <ScreenHeader title={t('contact.title')} back />
      <Text className="mb-5 text-sm leading-5 text-gray-500">{t('contact.subtitle')}</Text>
      {none ? (
        <EmptyState icon="chatbubbles-outline" title={t('contact.none')} />
      ) : (
        <>
          {settings.supportWhatsapp && (
            <Option
              icon={<WhatsAppIcon size={22} color="#FFFFFF" />}
              tint="#25D366"
              title="WhatsApp"
              subtitle={settings.supportWhatsapp}
              onPress={() => open(whatsappUrl(settings.supportWhatsapp ?? '', 'Hi BookDaraz,'))}
            />
          )}
          {settings.supportPhone && (
            <Option icon={ion('call', colors.primary)} tint="#CCFBF1" title={t('contact.call')} subtitle={settings.supportPhone} onPress={() => open(telUrl(settings.supportPhone ?? ''))} />
          )}
          {settings.supportEmail && (
            <Option
              icon={ion('mail', '#0369A1')}
              tint="#E0F2FE"
              title={t('contact.email')}
              subtitle={settings.supportEmail}
              onPress={() => open(`mailto:${settings.supportEmail}?subject=${encodeURIComponent('BookDaraz support')}`)}
            />
          )}
        </>
      )}
    </Screen>
  );
}
