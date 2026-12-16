import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, TextInput, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useT } from '@/i18n';

import { FONTS } from './Text';

interface SearchBarProps {
  value: string;
  onChangeText?: (v: string) => void;
  onSubmit?: () => void;
  /** Render as a tappable fake input (Home) that navigates elsewhere. */
  onPress?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function SearchBar({ value, onChangeText, onSubmit, onPress, placeholder, autoFocus }: SearchBarProps) {
  const t = useT();
  const content = (
    <View className="flex-row items-center rounded-2xl border border-gray-100 bg-gray-50 px-4">
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder ?? t('buy.searchPh')}
        placeholderTextColor="#9CA3AF"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        editable={!onPress}
        pointerEvents={onPress ? 'none' : 'auto'}
        className="ml-2 flex-1 py-3 text-base text-gray-900"
        style={{ fontFamily: FONTS.medium }}
      />
      {!!value && onChangeText && (
        <Pressable accessibilityLabel={t('a11y.clearSearch')} hitSlop={10} onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={18} color="#9CA3AF" />
        </Pressable>
      )}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="search" onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    content
  );
}
