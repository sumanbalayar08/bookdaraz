import { Text as RNText, type TextProps } from 'react-native';

/** Plus Jakarta Sans files, one per weight (loaded in the root layout). */
export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

function fontFor(className: string): string {
  if (/\bfont-(extrabold|black)\b/.test(className)) return FONTS.extrabold;
  if (/\bfont-bold\b/.test(className)) return FONTS.bold;
  if (/\bfont-semibold\b/.test(className)) return FONTS.semibold;
  if (/\bfont-medium\b/.test(className)) return FONTS.medium;
  return FONTS.regular;
}

/**
 * App-wide Text: picks the matching Jakarta weight file from the `font-*` class.
 * fontWeight is reset so Android doesn't fake-bold an already-bold file.
 * Devanagari falls back to the system Nepali font automatically.
 */
export function Text({ className = '', style, ...props }: TextProps & { className?: string }) {
  return <RNText className={className} style={[{ fontFamily: fontFor(className), fontWeight: 'normal' }, style]} {...props} />;
}
