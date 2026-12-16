import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { DISTRICTS } from '@/constants/districts';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/i18n';

import { SearchBar } from './SearchBar';
import { Text } from './Text';
import { EmptyState, InfoNotice } from './ui';

interface DistrictPickerProps {
  visible: boolean;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onClose: () => void;
  /** Adds an "All districts" row (filters); omit when a district is required (sell form). */
  allowAll?: boolean;
  /** Shown above the list, e.g. why "Near me" did not work. */
  notice?: string | null;
}

/** Full-screen searchable list of Nepal's districts. Search matches English and Nepali names. */
export function DistrictPicker({ visible, selectedId, onSelect, onClose, allowAll = false, notice }: DistrictPickerProps) {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = DISTRICTS.filter((x) => !q || x.en.toLowerCase().includes(q) || x.ne.includes(q)).map((x) => ({
      id: x.id as string | null,
      label: x[lang],
    }));
    return allowAll && !q ? [{ id: null, label: t('loc.all') }, ...matches] : matches;
  }, [query, lang, allowAll, t]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View className="w-full max-w-3xl flex-1 self-center px-4">
            <View className="flex-row items-center py-3">
              <Text className="flex-1 text-xl font-extrabold text-gray-900">{t('loc.choose')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')} hitSlop={10} onPress={close}>
                <Ionicons name="close" size={26} color={colors.text} />
              </Pressable>
            </View>
            {notice && (
              <View className="mb-3">
                <InfoNotice text={notice} />
              </View>
            )}
            <SearchBar value={query} onChangeText={setQuery} placeholder={t('loc.searchPh')} />
            <FlatList
              className="mt-2 flex-1"
              data={rows}
              keyExtractor={(r) => r.id ?? 'all'}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={20}
              ListEmptyComponent={<EmptyState icon="location-outline" title={t('loc.noMatch')} />}
              renderItem={({ item }) => {
                const selected = item.id === selectedId;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onSelect(item.id);
                      close();
                    }}
                    className="flex-row items-center border-b border-gray-100 py-3.5 active:bg-gray-50">
                    <Text className="flex-1 text-[15px] font-medium" style={{ color: selected ? colors.primary : colors.text }}>
                      {item.label}
                    </Text>
                    {selected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                  </Pressable>
                );
              }}
            />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
