import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { BookPlaceholder } from '@/components/svg';
import { Text } from '@/components/Text';
import { Button, EmptyState, ErrorState, InfoNotice, LoadingView, Row, ScreenHeader } from '@/components/ui';
import { VerifyEmailBanner } from '@/components/VerifyEmail';
import { locationLabel } from '@/constants/districts';
import { levelKey, universityName } from '@/constants/levels';
import { useAuth, useProfile } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n';
import { formatNPR } from '@/lib/format';
import { getBook } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import { canBuy, placeOrder } from '@/services/orders';
import type { Book } from '@/types';

/** Step 2 of buying: review the book, then Confirm Order. Pickup and contact come after. */
export default function ConfirmOrderScreen() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { lang, t } = useLanguage();
  const profile = useProfile();
  const { emailVerified } = useAuth();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  const load = useCallback(
    () =>
      getBook(bookId)
        .then((b) => {
          setBook(b);
          setError(null);
        })
        .catch((e) => setError(errorMessage(e)))
        .finally(() => setLoading(false)),
    [bookId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const confirm = async () => {
    if (!book) return;
    setPlacing(true);
    try {
      const id = await placeOrder(book, profile);
      // Replace, so Back from the order returns to the book instead of this form.
      router.replace({ pathname: '/order/[id]', params: { id } });
    } catch (e) {
      Alert.alert(t('order.placeFail'), errorMessage(e));
      void load();
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <LoadingView />;

  const level = levelKey(book?.level);
  const university = book ? universityName(book, lang) : '';
  const place = book ? locationLabel(book, lang) : '';

  return (
    <Screen>
      <ScreenHeader title={t('order.confirmTitle')} back />
      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !book || !canBuy(book) || book.ownerId === profile.id ? (
        <EmptyState icon="alert-circle-outline" title={t('order.unavailable')} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="flex-row">
            <View className="h-32 w-24 overflow-hidden rounded-xl bg-gray-100">
              {book.thumbnail ? <Image source={{ uri: book.thumbnail }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <BookPlaceholder />}
            </View>
            <View className="ml-4 flex-1 justify-center">
              <Text className="text-lg font-extrabold text-gray-900">{book.title}</Text>
              <Text className="mt-1 text-sm text-gray-500">{book.author}</Text>
            </View>
          </View>

          <View className="my-5 rounded-2xl border border-gray-100 px-4 py-2">
            <Row label={t('book.price')} value={formatNPR(book.salePrice)} bold />
            <Row label={t('order.seller')} value={book.ownerName} />
            {!!place && <Row label={t('form.district')} value={place} />}
            {level && <Row label={t('book.level')} value={t(level)} />}
            {!!university && <Row label={t('book.university')} value={university} />}
          </View>

          <InfoNotice text={t('order.confirmNote')} />
          {emailVerified ? (
            <Button title={t('order.confirm')} icon="checkmark-circle-outline" className="mt-5" loading={placing} onPress={confirm} />
          ) : (
            <View className="mt-5">
              <VerifyEmailBanner />
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
