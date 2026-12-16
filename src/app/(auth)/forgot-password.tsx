import Ionicons from '@expo/vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { FormError } from '@/components/AuthForm';
import { Text } from '@/components/Text';
import { Button, ScreenHeader, TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { errorMessage } from '@/services/firestore';

const makeSchema = (t: ReturnType<typeof useT>) => z.object({ email: z.string().trim().email(t('auth.err.email')) });
type Values = z.infer<ReturnType<typeof makeSchema>>;

export default function ForgotPasswordScreen() {
  const t = useT();
  const schema = useMemo(() => makeSchema(t), [t]);
  const { sendPasswordReset } = useAuth();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const submit = handleSubmit(async ({ email }) => {
    setError(undefined);
    try {
      await sendPasswordReset(email);
      setSentTo(email);
    } catch (e) {
      const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
      // Same message whether or not the account exists, so this can't be used to probe emails.
      if (code === 'auth/user-not-found') setSentTo(email);
      else setError(errorMessage(e));
    }
  });

  // Split around {email} so the address can be bold inside the translated sentence.
  const [sentBefore = '', sentAfter = ''] = t('auth.reset.sentBody').split('{email}');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, flexGrow: 1 }}>
          <View className="w-full max-w-md self-center">
            <ScreenHeader title={t('auth.reset.title')} back />
            {sentTo ? (
              <View className="mt-6 items-center">
                <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-50">
                  <Ionicons name="mail-open-outline" size={36} color="#0F766E" />
                </View>
                <Text className="mt-5 text-center text-xl font-extrabold text-gray-900">{t('auth.reset.sentTitle')}</Text>
                <Text className="mt-2 text-center text-sm leading-5 text-gray-500">
                  {sentBefore}
                  <Text className="font-semibold text-gray-700">{sentTo}</Text>
                  {sentAfter}
                </Text>
                <Button title={t('auth.reset.back')} className="mt-8 w-full" onPress={() => router.replace('/login')} />
              </View>
            ) : (
              <>
                <Text className="mb-6 mt-1 text-sm leading-5 text-gray-500">
                  {t('auth.reset.subtitle')}
                </Text>
                <FormError message={error} />
                <Controller
                  control={control}
                  name="email"
                  render={({ field }) => (
                    <TextField
                      label={t('auth.email')}
                      autoCapitalize="none"
                      autoComplete="email"
                      keyboardType="email-address"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      onSubmitEditing={() => void submit()}
                      error={errors.email?.message}
                    />
                  )}
                />
                <Button title={t('auth.reset.send')} onPress={submit} loading={isSubmitting} />
                <Text className="mt-4 text-center text-xs text-gray-400">{t('auth.reset.googleHint')}</Text>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
