import '../global.css';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RestrictedScreen } from '@/components/RestrictedScreen';
import { colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { LanguageProvider } from '@/i18n';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Known react-native-css-interop web quirk (whitespace from className parsed as a text
// node); harmless, web-dev-only, not reproducible in the native build. Expo's web LogBox
// overlay lives in @expo/log-box, not react-native's (web-only) stub.
if (Platform.OS === 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@expo/log-box/build/LogBox').default.ignoreLogs(['Unexpected text node']);
}

function RootNavigator() {
  const { initializing, firebaseUser, profile, restriction } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const signedIn = !!firebaseUser && !!profile;
  // If fonts fail to load we still start (system font fallback).
  const ready = !initializing && (fontsLoaded || !!fontError);

  // Keep the native splash up until fonts + auth are ready: no flash of unstyled text or login screen.
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;
  if (restriction) return <RestrictedScreen />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="book/[id]" />
        <Stack.Screen name="book/edit/[id]" />
        <Stack.Screen name="order/confirm/[bookId]" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="profile/orders" />
        <Stack.Screen name="profile/settings" />
        <Stack.Screen name="profile/listed" />
        <Stack.Screen name="profile/rented" />
        <Stack.Screen name="profile/sold" />
        <Stack.Screen name="profile/rental-history" />
        <Stack.Screen name="profile/contact" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <LanguageProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
