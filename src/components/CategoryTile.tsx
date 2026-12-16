import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, View } from 'react-native';

import { categoryMeta, categoryName } from '@/constants/categories';
import { useLanguage } from '@/i18n';
import type { Category } from '@/types';

import { Text } from './Text';

/** Icon tile used on Home for browsing by category. */
export function CategoryTile({ category, onPress }: { category: Category; onPress: () => void }) {
  const { lang } = useLanguage();
  const meta = categoryMeta(category.id);
  const name = categoryName(category.id, category.name, lang);
  return (
    // Width lives on a plain style object: NativeWind drops function-form `style` on Pressable when className is set.
    <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={onPress} style={{ width: 76 }} className="items-center active:opacity-70">
      <View style={{ backgroundColor: meta.bg }} className="h-14 w-14 items-center justify-center rounded-2xl">
        <MaterialCommunityIcons name={meta.icon} size={26} color={meta.fg} />
      </View>
      <Text style={{ width: 76 }} className="mt-1.5 text-center text-[11px] font-semibold leading-[14px] text-gray-700" numberOfLines={2}>
        {name}
      </Text>
    </Pressable>
  );
}
