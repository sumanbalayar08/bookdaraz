import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthShell, Button, FormError } from '@/components/AuthForm';
import { TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { errorMessage } from '@/services/firestore';

const makeSchema = (t: ReturnType<typeof useT>) =>
  z
    .object({
      name: z.string().trim().min(2, t('auth.err.name')).max(60),
      email: z.string().trim().email(t('auth.err.email')),
      password: z.string().min(6, t('auth.err.min6')),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { path: ['confirm'], message: t('auth.err.match') });
type Values = z.infer<ReturnType<typeof makeSchema>>;

export default function RegisterScreen() {
  const t = useT();
  const schema = useMemo(() => makeSchema(t), [t]);
  const { registerWithEmail } = useAuth();
  const [error, setError] = useState<string>();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '', confirm: '' } });

  const submit = handleSubmit(async ({ name, email, password }) => {
    setError(undefined);
    try {
      await registerWithEmail(name, email, password);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <AuthShell
      title={t('auth.createAccount')}
      subtitle={t('auth.registerSubtitle')}
      footer={{ text: t('auth.haveAccount'), linkText: t('auth.signIn'), href: '/login' }}>
      <FormError message={error} />
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextField label={t('auth.fullName')} autoComplete="name" textContentType="name" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.name?.message} />
        )}
      />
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
          <TextField label={t('auth.password')} secureTextEntry autoComplete="new-password" textContentType="newPassword" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.password?.message} />
        )}
      />
      <Controller
        control={control}
        name="confirm"
        render={({ field }) => (
          <TextField label={t('auth.confirmPassword')} secureTextEntry value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} onSubmitEditing={() => void submit()} error={errors.confirm?.message} />
        )}
      />
      <Button title={t('auth.createAccount')} onPress={submit} loading={isSubmitting} />
    </AuthShell>
  );
}
