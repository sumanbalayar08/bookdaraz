import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { z } from 'zod';

import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { Button, ScreenHeader, TextField } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useAuth, useProfile } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { pickSingleImage } from '@/lib/images';
import { errorMessage } from '@/services/firestore';
import { updateMyProfile } from '@/services/users';
import { Text } from '@/components/Text';

type T = ReturnType<typeof useT>;

const makeProfileSchema = (t: T) =>
  z.object({
    name: z.string().trim().min(2, t('auth.err.name')).max(60),
    phone: z
      .string()
      .trim()
      .refine((v) => v === '' || /^(\+?977)?9[78]\d{8}$/.test(v.replace(/[\s-]/g, '')), t('settings.err.phone')),
  });

const makePasswordSchema = (t: T) =>
  z
    .object({
      current: z.string().min(1, t('settings.err.current')),
      next: z.string().min(6, t('auth.err.min6')),
      confirm: z.string(),
    })
    .refine((v) => v.next === v.confirm, { path: ['confirm'], message: t('auth.err.match') });

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-6">
      <Text className="mb-3 text-base font-bold text-gray-900">{title}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const t = useT();
  const profileSchema = useMemo(() => makeProfileSchema(t), [t]);
  const passwordSchema = useMemo(() => makePasswordSchema(t), [t]);
  const profile = useProfile();
  const { isEmailUser, changePassword, deleteAccount } = useAuth();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const profileForm = useForm<z.infer<ReturnType<typeof makeProfileSchema>>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, phone: profile.phone ?? '' },
  });
  const passwordForm = useForm<z.infer<ReturnType<typeof makePasswordSchema>>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  });

  const changePhoto = async () => {
    try {
      setPhotoBusy(true);
      const image = await pickSingleImage('avatar');
      if (image) await updateMyProfile(profile.id, { photoURL: image });
    } catch (e) {
      Alert.alert(t('settings.photoFail'), errorMessage(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveProfile = profileForm.handleSubmit(async ({ name, phone }) => {
    try {
      await updateMyProfile(profile.id, { name: name.trim(), phone: phone.replace(/[\s-]/g, '') });
      Alert.alert(t('settings.saved'), t('settings.savedBody'));
    } catch (e) {
      Alert.alert(t('common.saveFail'), errorMessage(e));
    }
  });

  const savePassword = passwordForm.handleSubmit(async ({ current, next }) => {
    try {
      await changePassword(current, next);
      passwordForm.reset();
      Alert.alert(t('settings.passwordChanged'));
    } catch (e) {
      Alert.alert(t('settings.passwordFail'), errorMessage(e));
    }
  });

  const confirmDelete = () => {
    if (isEmailUser && !deletePassword) {
      Alert.alert(t('settings.enterPw'), t('settings.enterPwBody'));
      return;
    }
    Alert.alert(
      t('settings.deleteQ'),
      t('settings.deleteQBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteAccount(isEmailUser ? deletePassword : undefined);
            } catch (e) {
              Alert.alert(t('settings.deleteFail'), errorMessage(e));
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const { errors: pErr, isSubmitting: pBusy } = profileForm.formState;
  const { errors: wErr, isSubmitting: wBusy } = passwordForm.formState;

  return (
    <Screen>
      <ScreenHeader title={t('profile.settings')} back />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
          <View className="items-center">
            <Pressable accessibilityRole="button" accessibilityLabel={t('settings.changePhoto')} onPress={changePhoto} disabled={photoBusy}>
              <Avatar uri={profile.photoURL} name={profile.name} size={96} />
              <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary-700">
                {photoBusy ? <ActivityIndicator size="small" color="#fff" /> : <Text className="text-xs font-bold text-white">✎</Text>}
              </View>
            </Pressable>
            <Text className="mt-2 text-sm text-gray-500">{profile.email}</Text>
          </View>

          <Section title={t('settings.personal')}>
            <Controller
              control={profileForm.control}
              name="name"
              render={({ field }) => <TextField label={t('settings.name')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={pErr.name?.message} />}
            />
            <Controller
              control={profileForm.control}
              name="phone"
              render={({ field }) => (
                <TextField label={t('settings.phone')} keyboardType="phone-pad" placeholder="98XXXXXXXX" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={pErr.phone?.message} />
              )}
            />
            <Button title={t('settings.saveDetails')} onPress={saveProfile} loading={pBusy} />
          </Section>

          {isEmailUser && (
            <Section title={t('settings.changePassword')}>
              <Controller
                control={passwordForm.control}
                name="current"
                render={({ field }) => <TextField label={t('settings.current')} secureTextEntry value={field.value} onChangeText={field.onChange} error={wErr.current?.message} />}
              />
              <Controller
                control={passwordForm.control}
                name="next"
                render={({ field }) => <TextField label={t('settings.new')} secureTextEntry value={field.value} onChangeText={field.onChange} error={wErr.next?.message} />}
              />
              <Controller
                control={passwordForm.control}
                name="confirm"
                render={({ field }) => <TextField label={t('settings.confirmNew')} secureTextEntry value={field.value} onChangeText={field.onChange} error={wErr.confirm?.message} />}
              />
              <Button title={t('settings.changePassword')} variant="secondary" onPress={savePassword} loading={wBusy} />
            </Section>
          )}

          <Section title={t('settings.deleteAccount')}>
            <View className="rounded-xl border border-red-100 bg-red-50/50 p-4">
              <Text className="mb-3 text-sm leading-5 text-gray-700">
                {t('settings.deleteBody')}
              </Text>
              {isEmailUser ? (
                <TextField label={t('settings.deleteConfirmPw')} secureTextEntry value={deletePassword} onChangeText={setDeletePassword} />
              ) : (
                <Text className="mb-3 text-xs text-gray-500">{t('settings.deleteGoogle')}</Text>
              )}
              <Button title={t('settings.deleteMine')} variant="danger" loading={deleting} onPress={confirmDelete} />
            </View>
          </Section>
          <Text className="mt-6 text-center text-xs" style={{ color: colors.textMuted }}>
            BookDaraz v1.0.0
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
