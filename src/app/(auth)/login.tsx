import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { z } from 'zod';

import { AuthShell, Button, FormError } from '@/components/AuthForm';
import { Text } from '@/components/Text';
import { TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { errorMessage } from '@/services/firestore';

const makeSchema = (t: ReturnType<typeof useT>) =>
  z.object({
    email: z.string().trim().email(t('auth.err.email')),
    password: z.string().min(1, t('auth.err.password')),
  });
type Values = z.infer<ReturnType<typeof makeSchema>>;

export default function LoginScreen() {
  const t = useT();
  const schema = useMemo(() => makeSchema(t), [t]);
  const { signInWithEmail } = useAuth();
  const [error, setError] = useState<string>();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setError(undefined);
    try {
      await signInWithEmail(email, password);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <AuthShell
      title={t('auth.welcomeBack')}
      subtitle={t('auth.signInSubtitle')}
      footer={{
        text: t('auth.newHere'),
        linkText: t('auth.createAccount'),
        href: '/register',
      }}>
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
            textContentType="emailAddress"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <TextField
            label={t('auth.password')}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={() => void submit()}
            error={errors.password?.message}
          />
        )}
      />
      <View className="-mt-2 mb-4 items-end">
        <Link href="/forgot-password" asChild>
          <Pressable hitSlop={8}>
            <Text className="text-[13px] font-semibold text-primary-700">{t('auth.forgot')}</Text>
          </Pressable>
        </Link>
      </View>
      <Button title={t('auth.signIn')} onPress={submit} loading={isSubmitting} />
    </AuthShell>
  );
}
