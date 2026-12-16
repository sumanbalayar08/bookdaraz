import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Text';

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 flex-grow-0" contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            className="active:opacity-80">
            {/* Colors via plain style on a View (not toggled classNames) so they always update, incl. web. */}
            <View className="rounded-full px-4 py-2" style={{ backgroundColor: selected ? '#111827' : '#F3F4F6' }}>
              <Text className="text-[13px] font-semibold" style={{ color: selected ? '#FFFFFF' : '#374151' }}>
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
