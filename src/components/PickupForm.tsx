import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { districtName } from '@/constants/districts';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/i18n';
import { errorMessage } from '@/services/firestore';
import { savePickup } from '@/services/orders';
import type { Order } from '@/types';

import { DistrictPicker } from './DistrictPicker';
import { Text } from './Text';
import { Button, InfoNotice, TextField } from './ui';

/** Self pickup: the buyer says where they would like to meet. Admin confirms the exact place and time. */
export function PickupForm({ order, defaults, onSaved }: { order: Order; defaults: { district?: string; area?: string }; onSaved: () => void }) {
  const { lang, t } = useLanguage();
  const [district, setDistrict] = useState(order.pickupDistrict ?? defaults.district ?? '');
  const [area, setArea] = useState(order.pickupArea ?? defaults.area ?? '');
  const [picking, setPicking] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const length = area.trim().length;
  const areaError = submitted && (length < 2 || length > 60) ? t('order.err.area') : undefined;
  const districtError = submitted && !district;

  const save = async () => {
    setSubmitted(true);
    if (!district || length < 2 || length > 60) return;
    setSaving(true);
    try {
      await savePickup(order.id, district, area);
      onSaved();
    } catch (e) {
      Alert.alert(t('common.saveFail'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="mt-6">
      <Text className="text-base font-extrabold text-gray-900">{t('order.pickup')}</Text>
      <View className="mb-4 mt-2">
        <InfoNotice text={t('order.pickupNotice')} icon="people-outline" />
      </View>

      <Text className="mb-1.5 text-[13px] font-semibold text-gray-700">{t('form.district')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t('form.district')} onPress={() => setPicking(true)} className="mb-4 active:opacity-80">
        <View className="flex-row items-center rounded-2xl border px-4 py-3.5" style={{ backgroundColor: '#F9FAFB', borderColor: districtError ? '#F87171' : colors.border }}>
          <Ionicons name="location-outline" size={18} color={colors.textMuted} />
          <Text className="ml-2 flex-1 text-[15px] font-medium" style={{ color: district ? colors.text : '#9CA3AF' }}>
            {districtName(district, lang) || t('loc.choose')}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </View>
        {districtError && <Text className="mt-1 text-xs text-red-600">{t('form.err.district')}</Text>}
      </Pressable>
      <DistrictPicker visible={picking} selectedId={district || null} onSelect={(id) => setDistrict(id ?? '')} onClose={() => setPicking(false)} />

      <TextField label={t('order.area')} placeholder={t('form.areaPh')} value={area} onChangeText={setArea} error={areaError} hint={t('order.pickupHint')} />
      <Button title={t('order.savePickup')} loading={saving} onPress={save} />
    </View>
  );
}
