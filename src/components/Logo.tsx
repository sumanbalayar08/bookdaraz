import { LogoMark } from './svg';
import { View } from 'react-native';
import { Text } from '@/components/Text';

/** Placeholder brand mark until a logo file is provided. */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <View className="flex-row items-center">
      <LogoMark size={lg ? 56 : 36} />
      <Text className={`ml-2.5 font-extrabold text-gray-900 ${lg ? 'text-3xl' : 'text-xl'}`}>
        Book<Text className="text-primary-700">Daraz</Text>
      </Text>
    </View>
  );
}
