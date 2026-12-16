import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { BookForm } from '@/components/BookForm';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ui';
import { useAuth, useProfile } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { VerifyEmailGate } from '@/components/VerifyEmail';
import { createBook } from '@/services/books';
import { errorMessage } from '@/services/firestore';

export default function SellScreen() {
  const t = useT();
  const profile = useProfile();
  const { emailVerified } = useAuth();
  // Remount the form after a successful submit so it starts blank.
  const [formKey, setFormKey] = useState(0);

  return (
    <Screen>
      <ScreenHeader title={t('sell.title')} />
      {!emailVerified ? (
        <VerifyEmailGate action={t('verify.actionList')} />
      ) : (
        <BookForm
          key={formKey}
          submitLabel={t('sell.submit')}
          onSubmit={async (input, photos) => {
            try {
              await createBook(input, photos, {
                id: profile.id,
                name: profile.name,
              });
              setFormKey((k) => k + 1);
              Alert.alert(t('sell.submittedTitle'), t('sell.submittedBody'), [
                {
                  text: t('sell.myListings'),
                  onPress: () => router.push('/profile/listed'),
                },
                { text: t('common.ok') },
              ]);
            } catch (e) {
              Alert.alert(t('sell.fail'), errorMessage(e));
            }
          }}
        />
      )}
    </Screen>
  );
}
