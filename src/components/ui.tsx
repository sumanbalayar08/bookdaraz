import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { TONE_CLASSES, type Tone } from '@/constants/labels';
import { colors } from '@/constants/theme';
import { useT } from '@/i18n';

import { EmptyBooksArt } from './svg';
import { FONTS, Text } from './Text';

type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------- Button ----------

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const BUTTON_STYLES: Record<ButtonVariant, { box: string; text: string; spinner: string }> = {
  primary: { box: 'bg-primary-700 active:bg-primary-800', text: 'text-white', spinner: '#fff' },
  secondary: { box: 'border border-gray-300 bg-white active:bg-gray-50', text: 'text-gray-900', spinner: colors.text },
  danger: { box: 'bg-red-600 active:bg-red-700', text: 'text-white', spinner: '#fff' },
  ghost: { box: 'bg-transparent active:bg-gray-100', text: 'text-primary-700', spinner: colors.primary },
};

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  /** Custom left icon (e.g. an SVG brand mark); overrides `icon`. */
  leftIcon?: ReactNode;
  size?: 'md' | 'sm';
  className?: string;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, leftIcon, size = 'md', className = '' }: ButtonProps) {
  const s = BUTTON_STYLES[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      className={`flex-row items-center justify-center ${size === 'sm' ? 'rounded-xl px-3 py-2' : 'rounded-2xl px-4 py-4'} ${s.box} ${inactive ? 'opacity-60' : ''} ${className}`}>
      {loading ? (
        <ActivityIndicator color={s.spinner} />
      ) : (
        <>
          {leftIcon && <View style={{ marginRight: 6 }}>{leftIcon}</View>}
          {!leftIcon && icon && (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 16 : 18}
              color={variant === 'primary' || variant === 'danger' ? '#fff' : variant === 'ghost' ? colors.primary : colors.text}
              style={{ marginRight: 6 }}
            />
          )}
          <Text className={`shrink text-center font-semibold ${size === 'sm' ? 'text-sm' : 'text-base'} ${s.text}`}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

// ---------- TextField ----------

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, editable = true, multiline, secureTextEntry, ...props }: TextFieldProps) {
  // Password fields get a show/hide eye; starts hidden.
  const t = useT();
  const [revealed, setRevealed] = useState(false);
  const isPassword = !!secureTextEntry;
  return (
    <View className="mb-4">
      {label && <Text className="mb-1.5 text-[13px] font-semibold text-gray-700">{label}</Text>}
      <View className="justify-center">
        <TextInput
          placeholderTextColor="#9CA3AF"
          editable={editable}
          multiline={multiline}
          secureTextEntry={isPassword && !revealed}
          textAlignVertical={multiline ? 'top' : 'center'}
          // Border/background via style (not toggled classNames) so error state always updates.
          style={{
            fontFamily: FONTS.medium,
            borderColor: error ? '#F87171' : '#E5E7EB',
            backgroundColor: editable ? '#F9FAFB' : '#F3F4F6',
            paddingRight: isPassword ? 48 : 16,
          }}
          className={`rounded-2xl border px-4 py-3.5 text-[15px] ${editable ? 'text-gray-900' : 'text-gray-500'} ${multiline ? 'min-h-[110px]' : ''}`}
          {...props}
        />
        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? t('a11y.hidePassword') : t('a11y.showPassword')}
            hitSlop={10}
            onPress={() => setRevealed((r) => !r)}
            className="absolute right-3 h-9 w-9 items-center justify-center rounded-full active:bg-gray-200">
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text className="mt-1 text-xs text-red-600">{error}</Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-gray-500">{hint}</Text>
      ) : null}
    </View>
  );
}

// ---------- Badges ----------

export function Badge({ label, tone = 'gray' }: { label: string; tone?: Tone }) {
  const t = TONE_CLASSES[tone];
  return (
    <View className={`self-start rounded-md px-2 py-0.5 ${t.bg}`}>
      <Text className={`text-[11px] font-semibold ${t.text}`}>{label}</Text>
    </View>
  );
}

// ---------- Headers ----------

export function ScreenHeader({ title, back = false, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const t = useT();
  return (
    <View className="flex-row items-center py-3">
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('a11y.goBack')}
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          className="-ml-1 mr-2 rounded-full p-1 active:bg-gray-100">
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
      )}
      <Text className={`flex-1 font-extrabold tracking-tight text-gray-900 ${back ? 'text-xl' : 'text-2xl'}`} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mb-3 mt-7 flex-row items-center justify-between">
      <Text className="mr-3 flex-1 text-[17px] font-extrabold tracking-tight text-gray-900" numberOfLines={1}>
        {title}
      </Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8} className="shrink-0 flex-row items-center">
          <Text className="text-sm font-bold text-primary-700">{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </Pressable>
      )}
    </View>
  );
}

// ---------- States ----------

export function EmptyState({ icon, title, message, action }: { icon?: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View className="items-center justify-center px-8 py-16">
      {icon ? (
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-primary-50">
          <Ionicons name={icon} size={30} color={colors.primary} />
        </View>
      ) : (
        <View className="mb-4">
          <EmptyBooksArt size={96} />
        </View>
      )}
      <Text className="text-center text-base font-semibold text-gray-900">{title}</Text>
      {message && <Text className="mt-1 text-center text-sm text-gray-500">{message}</Text>}
      {action && <View className="mt-5">{action}</View>}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title={t('common.couldntLoad')}
      message={message}
      action={onRetry && <Button title={t('common.tryAgain')} variant="secondary" size="sm" icon="refresh" onPress={onRetry} />}
    />
  );
}

export function LoadingView() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

// ---------- Skeleton ----------

/** Pulsing gray block. Uses the native driver, so it costs nothing on the JS thread. */
export function Skeleton({ className = '' }: { className?: string }) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={{ opacity }} className={`rounded-lg bg-gray-200 ${className}`} />;
}

// ---------- Misc ----------

export function InfoNotice({ text, icon = 'information-circle-outline' }: { text: string; icon?: IconName }) {
  return (
    <View className="flex-row items-start rounded-xl bg-amber-50 p-3">
      <Ionicons name={icon} size={18} color="#B45309" style={{ marginRight: 8, marginTop: 1 }} />
      <Text className="flex-1 text-sm text-amber-800">{text}</Text>
    </View>
  );
}

export function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between gap-3 py-1.5">
      <Text className="shrink text-sm text-gray-500">{label}</Text>
      <Text className={`shrink text-right text-sm ${bold ? 'font-bold text-gray-900' : 'font-medium text-gray-800'}`}>{value}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className="mr-2 active:opacity-80">
      <View
        className="rounded-full border px-4 py-2"
        style={{ backgroundColor: selected ? '#111827' : '#FFFFFF', borderColor: selected ? '#111827' : '#E5E7EB' }}>
        <Text className="text-[13px] font-semibold" style={{ color: selected ? '#FFFFFF' : '#374151' }} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
