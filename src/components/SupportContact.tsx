import { useEffect, useState } from 'react';
import { Alert, Linking, View } from 'react-native';

import { useT } from '@/i18n';
import { telUrl, whatsappUrl } from '@/lib/phone';
import { getAppSettings } from '@/services/settings';
import type { AppSettings } from '@/types';

import { WhatsAppIcon } from './svg';
import { Text } from './Text';
import { Button } from './ui';

/** BookDaraz's own WhatsApp and phone (Admin → Settings). `message` is pre-written for WhatsApp. */
export function SupportContact({ message }: { message: string }) {
  const t = useT();
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    getAppSettings(true)
      .then(setSettings)
      .catch(() => setSettings({}));
  }, []);

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert(t('common.cannotOpenTitle'), t('common.cannotOpen')));

  if (!settings) return null;
  const { supportPhone: phone, supportWhatsapp: whatsapp } = settings;
  return (
    <View className="mt-6">
      <Text className="mb-2 text-base font-extrabold text-gray-900">{t('order.contactTitle')}</Text>
      {!phone && !whatsapp && <Text className="text-sm text-gray-500">{t('contact.none')}</Text>}
      {!!whatsapp && (
        <Button title={`WhatsApp · ${whatsapp}`} leftIcon={<WhatsAppIcon size={18} color="#FFFFFF" />} onPress={() => open(whatsappUrl(whatsapp, message))} />
      )}
      {!!phone && <Button title={`${t('contact.call')} · ${phone}`} icon="call-outline" variant="secondary" className="mt-2.5" onPress={() => open(telUrl(phone))} />}
    </View>
  );
}
