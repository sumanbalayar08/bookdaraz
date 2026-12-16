import { Pressable, View } from 'react-native';

import { useLanguage, type Lang } from '@/i18n';

import { Text } from './Text';

const OPTIONS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ne', label: 'नेपाली' },
];

/** English ⇄ नेपाली segmented switch. Colors via style so they always update (web too). */
export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  return (
    <View className="flex-row rounded-full bg-gray-100 p-1" accessibilityRole="radiogroup">
      {OPTIONS.map((o) => {
        const selected = o.value === lang;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => setLang(o.value)}
            className="active:opacity-80">
            <View
              className={`rounded-full ${compact ? 'px-3 py-1' : 'px-4 py-1.5'}`}
              style={{ backgroundColor: selected ? '#FFFFFF' : 'transparent', elevation: selected ? 1 : 0 }}>
              <Text className={`${compact ? 'text-xs' : 'text-[13px]'} font-bold`} style={{ color: selected ? '#0F766E' : '#6B7280' }}>
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
