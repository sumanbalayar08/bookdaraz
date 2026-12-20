import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { BookForm } from '@/components/BookForm';
import { Screen } from '@/components/Screen';
import { EmptyState, LoadingView, ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useT } from '@/i18n';
import { getBook, getBookPhotos, getSellerPhone, updateBook, type Photo } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import type { Book } from '@/types';

export default function EditBookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const profile = useProfile();
  const [book, setBook] = useState<Book | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const b = await getBook(id);
        if (b && b.ownerId === profile.id) {
          const [p, sellerPhone] = await Promise.all([getBookPhotos(b), getSellerPhone(b.id)]);
          setPhotos(p);
          setPhone(sellerPhone);
        }
        setBook(b);
      } catch (e) {
        Alert.alert(t('common.couldntLoad'), errorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, profile.id, t]);

  if (loading) return <LoadingView />;

  const canEdit = book && book.ownerId === profile.id && book.status !== 'sold';

  return (
    <Screen>
      <ScreenHeader title={t('book.editListing')} back />
      {!canEdit ? (
        <EmptyState icon="lock-closed-outline" title={t('book.cantEdit')} message={t('book.cantEditBody')} />
      ) : (
        <BookForm
          initial={book}
          initialPhotos={photos}
          initialPhone={phone}
          submitLabel={t('book.saveChanges')}
          onSubmit={async (input, next) => {
            try {
              await updateBook(book, input, next, photos);
              router.back();
            } catch (e) {
              Alert.alert(t('common.saveFail'), errorMessage(e));
            }
          }}
        />
      )}
    </Screen>
  );
}
