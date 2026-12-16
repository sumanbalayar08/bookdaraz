import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useT } from '@/i18n';
import { pickBookPhotos } from '@/lib/images';
import { MAX_PHOTOS, type Photo } from '@/services/books';

import { BookPlaceholder } from './svg';
import { Text } from '@/components/Text';

interface PhotoPickerProps {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  error?: string;
}

/** Up to 3 book photos. First photo is the cover. Tap a photo to make it the cover. */
export function PhotoPicker({ photos, onChange, error }: PhotoPickerProps) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const remaining = MAX_PHOTOS - photos.length;

  const add = async () => {
    try {
      setBusy(true);
      const picked = await pickBookPhotos(remaining);
      if (picked.length) onChange([...photos, ...picked].slice(0, MAX_PHOTOS));
    } catch (e) {
      Alert.alert(t('form.photoError'), e instanceof Error ? e.message : t('photo.addFail'));
    } finally {
      setBusy(false);
    }
  };

  const remove = (i: number) => onChange(photos.filter((_, idx) => idx !== i));
  const makeCover = (i: number) => {
    if (i === 0) return;
    const next = [...photos];
    const [p] = next.splice(i, 1);
    if (p) onChange([p, ...next]);
  };

  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-sm font-medium text-gray-700">{t('form.photos', { n: MAX_PHOTOS })}</Text>
      <View className="flex-row gap-3">
        {photos.map((p, i) => (
          <Pressable key={`${i}-${p.thumb.length}`} onPress={() => makeCover(i)} className="relative h-28 w-20 overflow-hidden rounded-lg bg-gray-100">
            <Image source={{ uri: p.thumb }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            {i === 0 && (
              <View className="absolute bottom-0 left-0 right-0 bg-primary-700/90 py-0.5">
                <Text className="text-center text-[10px] font-semibold text-white">{t('form.cover')}</Text>
              </View>
            )}
            <Pressable
              accessibilityLabel={t('photo.remove')}
              hitSlop={8}
              onPress={() => remove(i)}
              className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60">
              <Ionicons name="close" size={14} color="#fff" />
            </Pressable>
          </Pressable>
        ))}
        {Array.from({ length: remaining }, (_, k) => {
          const isNext = k === 0;
          return (
            <Pressable
              key={`empty-${k}`}
              accessibilityRole="button"
              accessibilityLabel={isNext ? t('photo.add') : t('photo.emptySlot')}
              onPress={add}
              disabled={busy}
              className="h-28 w-20 overflow-hidden rounded-lg border-2 border-dashed active:opacity-80"
              style={{ borderColor: error && isNext ? '#F87171' : '#E5E7EB' }}>
              {/* Mock cover preview so empty slots show what goes there */}
              <View className="absolute inset-0" style={{ opacity: isNext ? 1 : 0.45 }}>
                <BookPlaceholder />
              </View>
              {isNext && (
                <View className="flex-1 items-center justify-end pb-2">
                  <View className="flex-row items-center rounded-full bg-white/95 px-2 py-1">
                    {busy ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Ionicons name="camera-outline" size={12} color={colors.primary} />
                        <Text className="ml-1 text-[10px] font-semibold text-primary-800">{photos.length === 0 ? t('form.cover') : t('form.add')}</Text>
                      </>
                    )}
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text className="mt-1 text-xs text-red-600">{error}</Text>
      ) : (
        photos.length > 1 && <Text className="mt-1 text-xs text-gray-500">{t('form.makeCover')}</Text>
      )}
    </View>
  );
}
