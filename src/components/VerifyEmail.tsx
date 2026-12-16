import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';

import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { errorMessage } from '@/services/firestore';

import { Text } from './Text';
import { Button } from './ui';

const RESEND_COOLDOWN_S = 60;

/** Resend with a cooldown (Firebase rate-limits verification emails). */
function useVerificationActions() {
  const t = useT();
  const { resendVerification, checkVerification } = useAuth();
  const [cooldown, setCooldown] = useState(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = async () => {
    try {
      await resendVerification();
      setCooldown(RESEND_COOLDOWN_S);
      Alert.alert(t('verify.sent'), t('verify.sentBody'));
    } catch (e) {
      Alert.alert(t('verify.sendFail'), errorMessage(e));
    }
  };

  const check = async () => {
    setChecking(true);
    try {
      const ok = await checkVerification();
      if (!ok) Alert.alert(t('verify.notYet'), t('verify.notYetBody'));
    } catch (e) {
      Alert.alert(t('verify.checkFail'), errorMessage(e));
    } finally {
      setChecking(false);
    }
  };

  return { cooldown, checking, resend, check };
}

/** Slim banner for Home / detail screens. Renders nothing once verified. */
export function VerifyEmailBanner() {
  const t = useT();
  const { emailVerified, firebaseUser } = useAuth();
  const { cooldown, checking, resend, check } = useVerificationActions();
  if (emailVerified || !firebaseUser) return null;

  return (
    <View className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
      <View className="flex-row items-start">
        <Ionicons name="mail-unread-outline" size={20} color="#B45309" style={{ marginTop: 1 }} />
        <View className="ml-2.5 flex-1">
          <Text className="text-sm font-bold text-amber-950">{t('verify.title')}</Text>
          <Text className="mt-0.5 text-xs leading-4 text-amber-800">
            {t('verify.banner', { email: firebaseUser.email ?? '' })}
          </Text>
        </View>
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2">
        <Pressable onPress={check} disabled={checking} className="flex-row items-center rounded-full bg-amber-900 px-3.5 py-2 active:opacity-80">
          {checking ? <ActivityIndicator size="small" color="#fff" /> : <Text className="text-xs font-bold text-white">{t('verify.done')}</Text>}
        </Pressable>
        <Pressable onPress={resend} disabled={cooldown > 0} className="rounded-full border border-amber-300 px-3.5 py-2 active:opacity-80">
          <Text className="text-xs font-bold" style={{ color: cooldown > 0 ? '#D97706' : '#78350F' }}>
            {cooldown > 0 ? t('verify.resendIn', { s: cooldown }) : t('verify.resend')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Full-screen gate (Sell tab) shown instead of the form until verified. */
export function VerifyEmailGate({ action }: { action: string }) {
  const t = useT();
  const { firebaseUser } = useAuth();
  const { cooldown, checking, resend, check } = useVerificationActions();
  return (
    <View className="flex-1 items-center justify-center px-6">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-amber-50">
        <Ionicons name="mail-unread-outline" size={36} color="#B45309" />
      </View>
      <Text className="mt-5 text-center text-xl font-extrabold text-gray-900">{t('verify.gateTitle')}</Text>
      <Text className="mt-2 text-center text-sm leading-5 text-gray-500">
        {t('verify.gateBody', { action })}{'\n'}
        <Text className="font-semibold text-gray-700">{firebaseUser?.email}</Text>
      </Text>
      <View className="mt-6 w-full max-w-xs gap-3">
        <Button title={t('verify.done')} icon="checkmark-circle-outline" loading={checking} onPress={check} />
        <Button title={cooldown > 0 ? t('verify.resendIn', { s: cooldown }) : t('verify.resend')} variant="secondary" disabled={cooldown > 0} onPress={resend} />
      </View>
      <Text className="mt-4 text-center text-xs text-gray-400">{t('verify.spam')}</Text>
    </View>
  );
}
