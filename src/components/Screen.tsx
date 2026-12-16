import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

interface ScreenProps {
  children: ReactNode;
  className?: string;
}

/**
 * Top-level screen wrapper: white background, top safe area (tab bar handles the bottom),
 * and a max content width so layouts stay readable on tablets.
 */
export function Screen({ children, className = '' }: ScreenProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View className={`w-full max-w-3xl flex-1 self-center px-4 ${className}`}>{children}</View>
    </SafeAreaView>
  );
}
