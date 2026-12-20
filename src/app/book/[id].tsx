import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BookPlaceholder } from '@/components/svg';
import { Text } from '@/components/Text';
import { VerifyEmailBanner } from '@/components/VerifyEmail';
import { Badge, Button, EmptyState, ErrorState, InfoNotice, LoadingView, Row } from '@/components/ui';
import { categoryMeta, categoryName } from '@/constants/categories';
import { locationLabel } from '@/constants/districts';
import { BOOK_STATUS, conditionLabel } from '@/constants/labels';
import { levelKey, universityName } from '@/constants/levels';
import { colors } from '@/constants/theme';
import { useAuth, useProfile } from '@/hooks/useAuth';
import { useBookActions } from '@/hooks/useBookActions';
import { useLanguage } from '@/i18n';
import { formatNPR } from '@/lib/format';
import { telUrl } from '@/lib/phone';
import { getBook, getBookPhotos, getSellerPhone, recordView, type Photo } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import { canBuy, findOpenOrder } from '@/services/orders';
import { hasOpenRequest, requestRental } from '@/services/rentals';
import type { Book } from '@/types';

const MAX_WIDTH = 768;
type McIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

function Gallery({ book, photos, topInset }: { book: Book; photos: Photo[]; topInset: number }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const width = Math.min(screenWidth, MAX_WIDTH);
  // Cap by screen height so the photo doesn't fill the whole screen on tablets / landscape.
  const height = Math.round(Math.min(width * 0.95, screenHeight * 0.55)) + topInset;
  const [index, setIndex] = useState(0);
  // Show the cover thumbnail instantly, swap to full photos when they arrive.
  const sources = photos.length ? photos.map((p) => p.data) : book.thumbnail ? [book.thumbnail] : [];
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <View className="self-center bg-primary-50" style={{ width, height }}>
      {sources.length === 0 ? (
        <BookPlaceholder />
      ) : (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onEnd}>
          {sources.map((uri, i) => (
            // Blurred backdrop + contained cover: any photo shape looks good.
            <View key={i} style={{ width, height }}>
              <Image source={{ uri }} style={{ position: 'absolute', width, height }} contentFit="cover" blurRadius={24} />
              <View style={{ position: 'absolute', width, height, backgroundColor: 'rgba(255,255,255,0.35)' }} />
              <Image source={{ uri }} style={{ width, height: height - topInset - 24, marginTop: topInset + 12 }} contentFit="contain" transition={150} />
            </View>
          ))}
        </ScrollView>
      )}
      {sources.length > 1 && (
        <View className="absolute bottom-8 left-0 right-0 flex-row justify-center gap-1.5">
          {sources.map((_, i) => (
            <View key={i} className="h-1.5 rounded-full" style={{ width: i === index ? 20 : 6, backgroundColor: i === index ? '#111827' : 'rgba(17,24,39,0.3)' }} />
          ))}
        </View>
      )}
    </View>
  );
}

function InfoChip({ icon, label, value, tint }: { icon: McIcon; label: string; value: string; tint?: { bg: string; fg: string } }) {
  return (
    <View className="min-w-[30%] flex-1 rounded-2xl bg-gray-50 p-3">
      <View style={{ backgroundColor: tint?.bg ?? '#E5E7EB' }} className="h-8 w-8 items-center justify-center rounded-lg">
        <MaterialCommunityIcons name={icon} size={17} color={tint?.fg ?? colors.text} />
      </View>
      <Text className="mt-2 text-[11px] text-gray-500">{label}</Text>
      <Text className="text-[13px] font-bold text-gray-900" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function CircleButton({ icon, onPress, label }: { icon: ComponentProps<typeof Ionicons>['name']; onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-sm shadow-black/10 active:opacity-80"
      style={{ elevation: 2 }}>
      <Ionicons name={icon} size={22} color={colors.text} />
    </Pressable>
  );
}

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lang, t } = useLanguage();
  const profile = useProfile();
  const { emailVerified, isAdmin } = useAuth();
  const insets = useSafeAreaInsets();
  const [book, setBook] = useState<Book | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const b = await getBook(id);
      setBook(b);
      setLoading(false);
      if (!b) return;
      if (b.status === 'approved' && b.ownerId !== profile.id) recordView(b.id);
      const [p, open, orderId] = await Promise.all([
        getBookPhotos(b),
        b.isForRent && b.ownerId !== profile.id ? hasOpenRequest(profile.id, b.id) : Promise.resolve(false),
        b.isForSale && b.ownerId !== profile.id ? findOpenOrder(profile.id, b.id) : Promise.resolve(null),
      ]);
      setPhotos(p);
      setRequested(open);
      setOpenOrderId(orderId);
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }, [id, profile.id]);

  // Reload when returning from Edit so changes show.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const { confirmDelete, confirmSold } = useBookActions(() => router.back());
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const sendRentRequest = async () => {
    if (!book) return;
    setRequesting(true);
    try {
      await requestRental(book, profile);
      setRequested(true);
      Alert.alert(t('book.reqSentTitle'), t('book.reqSentBody'));
    } catch (e) {
      Alert.alert(t('book.reqFail'), errorMessage(e));
    } finally {
      setRequesting(false);
    }
  };

  // Admin only: buyers never see the seller's number.
  const callSeller = async () => {
    if (!book) return;
    try {
      const phone = await getSellerPhone(book.id);
      if (phone) await Linking.openURL(telUrl(phone));
      else Alert.alert('No phone number for this seller');
    } catch (e) {
      Alert.alert('Could not call', errorMessage(e));
    }
  };

  if (loading) return <LoadingView />;

  if (error || !book) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="px-4 py-2">
          <CircleButton icon="chevron-back" label={t('a11y.goBack')} onPress={goBack} />
        </View>
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <EmptyState icon="alert-circle-outline" title={t('book.notFound')} message={t('book.notFoundBody')} />
        )}
      </View>
    );
  }

  const isOwner = book.ownerId === profile.id;
  const showBuyBar = !isOwner && book.isForSale && (book.status === 'approved' || !!openOrderId);
  const level = levelKey(book.level);
  const university = universityName(book, lang);
  const cat = categoryMeta(book.categoryId);
  const place = locationLabel(book, lang);
  const catName = categoryName(book.categoryId, book.categoryName, lang);

  return (
    <View className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: showBuyBar || isOwner ? 120 : 40 }}>
        <Gallery book={book} photos={photos} topInset={insets.top} />

        {/* Content sheet overlaps the image slightly */}
        <View className="-mt-5 w-full max-w-3xl self-center rounded-t-3xl bg-white px-5 pt-6">
          <View className="flex-row flex-wrap items-center gap-2">
            <Badge label={catName} tone="teal" />
            {book.isFeatured && <Badge label={t('book.featured')} tone="amber" />}
            {isOwner && <Badge label={t(BOOK_STATUS[book.status].key)} tone={BOOK_STATUS[book.status].tone} />}
            {level && book.level !== 'none' && <Badge label={t(level)} tone="blue" />}
            {!!university && <Badge label={university} tone="blue" />}
            {book.isRented && <Badge label={t('book.currentlyRented')} tone="amber" />}
            {book.isReserved && <Badge label={t('order.reserved')} tone="amber" />}
          </View>
          <Text className="mt-3 text-2xl font-extrabold leading-8 tracking-tight text-gray-900">{book.title}</Text>
          <Text className="mt-1 text-[15px] text-gray-500">
            {t('book.by')} <Text className="font-semibold text-gray-700">{book.author}</Text>
          </Text>
          {!!place && (
            <View className="mt-2 flex-row items-center">
              <Ionicons name="location-outline" size={16} color={colors.primary} />
              <Text className="ml-1 flex-1 text-[13px] font-medium text-gray-600">{place}</Text>
            </View>
          )}

          <View className="mt-5 flex-row gap-2.5">
            <InfoChip icon="star-four-points-outline" label={t('book.condition')} value={conditionLabel(book.condition, t)} tint={{ bg: '#CCFBF1', fg: '#0F766E' }} />
            <InfoChip icon={cat.icon} label={t('book.category')} value={catName} tint={{ bg: cat.bg, fg: cat.fg }} />
            <InfoChip icon="eye-outline" label={t('book.views')} value={String(book.views)} tint={{ bg: '#E0F2FE', fg: '#0369A1' }} />
          </View>

          <Text className="mt-6 text-base font-extrabold text-gray-900">{t('book.about')}</Text>
          <Text className="mt-1.5 text-[14px] leading-6 text-gray-600">{book.description}</Text>

          {/* Seller */}
          <View className="mt-6 flex-row items-center rounded-2xl border border-gray-100 p-3.5">
            <Avatar size={44} />
            <View className="ml-3 flex-1">
              <Text className="text-[11px] text-gray-500">{t('book.listedBy')}</Text>
              <Text className="text-[15px] font-bold text-gray-900" numberOfLines={1}>
                {isOwner ? t('book.you') : book.ownerName}
              </Text>
            </View>
            {isAdmin && !isOwner && (
              <Pressable
                accessibilityLabel={t('book.callSeller')}
                onPress={callSeller}
                className="h-10 w-10 items-center justify-center rounded-full bg-primary-50 active:opacity-70">
                <Ionicons name="call" size={18} color={colors.primary} />
              </Pressable>
            )}
          </View>

          {book.isForRent && (
            <View className="mt-6 overflow-hidden rounded-2xl border border-primary-100 bg-primary-50/40">
              <View className="flex-row items-center bg-primary-50 px-4 py-3">
                <Ionicons name="time" size={18} color={colors.primary} />
                <Text className="ml-2 text-[15px] font-extrabold text-primary-900">{t('book.rentThis')}</Text>
              </View>
              <View className="px-4 pb-4 pt-2">
                <Row label={t('book.rentFee')} value={t('book.rentFeeFor', { fee: formatNPR(book.rentFee ?? 0), days: book.rentPeriodDays ?? 0 })} />
                <Row label={t('book.deposit')} value={formatNPR(book.deposit ?? book.salePrice)} bold />
                <Text className="mt-2 text-xs leading-5 text-gray-500">{t('book.lateRule')}</Text>
                <View className="mt-3">
                  <InfoNotice text={t('common.offlineNotice')} />
                </View>
                {!isOwner &&
                  (book.isReserved ? (
                    <Text className="mt-3 text-center text-sm font-semibold text-amber-700">{t('order.reserved')}</Text>
                  ) : book.isRented ? (
                    <Text className="mt-3 text-center text-sm font-semibold text-amber-700">{t('book.rentedLater')}</Text>
                  ) : requested ? (
                    <View className="mt-3 flex-row items-center justify-center rounded-xl bg-white py-3">
                      <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                      <Text className="ml-1.5 text-sm font-bold text-primary-700">{t('book.requestSent')}</Text>
                    </View>
                  ) : book.status === 'approved' && !emailVerified ? (
                    <View className="mt-1">
                      <VerifyEmailBanner />
                    </View>
                  ) : book.status === 'approved' ? (
                    <Button title={t('book.sendRequest')} icon="paper-plane-outline" variant="secondary" className="mt-3" loading={requesting} onPress={sendRentRequest} />
                  ) : null)}
              </View>
            </View>
          )}

          {isOwner && book.status !== 'sold' && (
            <View className="mt-6 gap-3">
              {book.status === 'approved' && book.isForSale && (
                <Button title={t('book.markSold')} icon="checkmark-done-outline" variant="secondary" onPress={() => confirmSold(book)} />
              )}
              <Button title={t('book.deleteListing')} icon="trash-outline" variant="ghost" onPress={() => confirmDelete(book)} />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating top controls */}
      <View className="absolute left-0 right-0 flex-row justify-between px-4" style={{ top: insets.top + 8 }}>
        <CircleButton icon="chevron-back" label={t('a11y.goBack')} onPress={goBack} />
        {isOwner && book.status !== 'sold' && (
          <CircleButton icon="create-outline" label={t('book.editListing')} onPress={() => router.push({ pathname: '/book/edit/[id]', params: { id: book.id } })} />
        )}
      </View>

      {/* Sticky bottom bar */}
      {showBuyBar && (
        <View
          className="absolute bottom-0 left-0 right-0 border-t border-gray-100 bg-white px-5 pt-3 shadow-lg shadow-black/10"
          style={{ paddingBottom: Math.max(insets.bottom, 12), elevation: 12 }}>
          <View className="w-full max-w-3xl flex-row items-center self-center">
            <View className="mr-3 flex-1">
              <Text className="text-[11px] text-gray-500">{t('book.price')}</Text>
              <Text className="text-xl font-extrabold text-gray-900" numberOfLines={1}>
                {formatNPR(book.salePrice)}
              </Text>
            </View>
            {openOrderId ? (
              <Button title={t('order.view')} icon="bag-check-outline" onPress={() => router.push({ pathname: '/order/[id]', params: { id: openOrderId } })} />
            ) : (
              <Button
                title={canBuy(book) ? t('order.buy') : t(book.isReserved ? 'order.reserved' : 'book.currentlyRented')}
                icon={canBuy(book) ? 'bag-handle-outline' : undefined}
                disabled={!canBuy(book)}
                onPress={() => router.push({ pathname: '/order/confirm/[bookId]', params: { bookId: book.id } })}
              />
            )}
          </View>
        </View>
      )}
    </View>
  );
}
