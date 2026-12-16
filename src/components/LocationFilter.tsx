import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { districtName } from '@/constants/districts';
import { colors } from '@/constants/theme';
import { useLanguage, type TKey } from '@/i18n';
import { locateNearbyDistricts, type LocateFailure } from '@/lib/location';

import { DistrictPicker } from './DistrictPicker';
import { Text } from './Text';

/** null = all of Nepal. `near` holds the districts around the user, nearest first. */
export type LocationValue = { kind: 'district' | 'near'; districts: string[] } | null;

const FAILURE_KEY: Record<LocateFailure, TKey> = {
  denied: 'loc.denied',
  unavailable: 'loc.unavailable',
  outside: 'loc.outside',
};

interface PillProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  active: boolean;
  busy?: boolean;
  trailing: ComponentProps<typeof Ionicons>['name'] | null;
  onPress: () => void;
}

function Pill({ icon, label, active, busy, trailing, onPress }: PillProps) {
  const color = active ? colors.primary : '#374151';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, busy: !!busy }}
      disabled={busy}
      onPress={onPress}
      className="shrink active:opacity-80">
      <View
        className="h-10 flex-row items-center rounded-full border px-3.5"
        style={{ backgroundColor: active ? '#F0FDFA' : '#FFFFFF', borderColor: active ? colors.primary : colors.border }}>
        {busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name={icon} size={16} color={color} />}
        <Text className="mx-1.5 shrink text-[13px] font-semibold" style={{ color }} numberOfLines={1}>
          {label}
        </Text>
        {trailing && <Ionicons name={trailing} size={14} color={color} />}
      </View>
    </Pressable>
  );
}

/** "Near me" and district pills. If locating fails, opens the district list with the reason. */
export function LocationFilter({ value, onChange }: { value: LocationValue; onChange: (v: LocationValue) => void }) {
  const { lang, t } = useLanguage();
  const [locating, setLocating] = useState(false);
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const near = value?.kind === 'near';
  const districtId = value?.kind === 'district' ? value.districts[0] : null;

  const toggleNear = async () => {
    if (near) {
      onChange(null);
      return;
    }
    setLocating(true);
    const result = await locateNearbyDistricts();
    setLocating(false);
    if (result.ok) {
      onChange({ kind: 'near', districts: result.districts });
    } else {
      setNotice(t(FAILURE_KEY[result.reason]));
      setPicking(true);
    }
  };

  return (
    <View className="flex-row items-center gap-2">
      <Pill icon="navigate-outline" label={t('loc.nearMe')} active={near} busy={locating} trailing={near ? 'close' : null} onPress={() => void toggleNear()} />
      <Pill
        icon="location-outline"
        label={districtId ? districtName(districtId, lang) : t('loc.all')}
        active={!!districtId}
        trailing="chevron-down"
        onPress={() => {
          setNotice(null);
          setPicking(true);
        }}
      />
      <DistrictPicker
        visible={picking}
        allowAll
        selectedId={districtId}
        notice={notice}
        onSelect={(id) => onChange(id ? { kind: 'district', districts: [id] } : null)}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}
