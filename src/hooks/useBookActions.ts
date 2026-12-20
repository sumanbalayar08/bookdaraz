import { Alert } from 'react-native';

import { useT } from '@/i18n';
import { deleteBook, markBookSold } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import type { Book } from '@/types';

/** Confirmed owner actions shared by the detail screen and My Listings. */
export function useBookActions(onDone: () => void) {
  const t = useT();
  const confirmDelete = (book: Book) => {
    if (book.isReserved) {
      Alert.alert(t('actions.reservedTitle'), t('actions.reservedBody'));
      return;
    }
    if (book.isRented) {
      Alert.alert(t('actions.rentedTitle'), t('actions.rentedDelete'));
      return;
    }
    Alert.alert(t('actions.deleteTitle'), t('actions.deleteBody', { title: book.title }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          deleteBook(book)
            .then(onDone)
            .catch((e) => Alert.alert(t('actions.deleteFail'), errorMessage(e))),
      },
    ]);
  };

  const confirmSold = (book: Book) => {
    if (book.isReserved) {
      Alert.alert(t('actions.reservedTitle'), t('actions.reservedBody'));
      return;
    }
    if (book.isRented) {
      Alert.alert(t('actions.rentedTitle'), t('actions.rentedSold'));
      return;
    }
    Alert.alert(t('actions.soldTitle'), t('actions.soldBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('actions.soldConfirm'),
        onPress: () =>
          markBookSold(book.id)
            .then(onDone)
            .catch((e) => Alert.alert(t('actions.fail'), errorMessage(e))),
      },
    ]);
  };

  return { confirmDelete, confirmSold };
}
