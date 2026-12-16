import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { ImagePlaceholder } from '@/components/svg';
import { SimpleList } from '@/components/SimpleList';
import { Button, ScreenHeader, TextField } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useAsyncList } from '@/hooks/useAsyncList';
import { pickSingleImage } from '@/lib/images';
import { addBanner, deleteBanner, listAllBanners, moveBanner, setBannerActive } from '@/services/banners';
import { errorMessage } from '@/services/firestore';
import type { Banner } from '@/types';
import { Text } from '@/components/Text';

function AddBanner({ existing, onAdded }: { existing: Banner[]; onAdded: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    try {
      setBusy(true);
      setImage(await pickSingleImage('banner'));
    } catch (e) {
      Alert.alert('Photo error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!image) return;
    if (link && !/^https?:\/\//i.test(link.trim())) {
      Alert.alert('Invalid link', 'Links must start with http:// or https://');
      return;
    }
    setBusy(true);
    try {
      await addBanner(image, link, existing);
      setImage(null);
      setLink('');
      onAdded();
    } catch (e) {
      Alert.alert('Could not add banner', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="mb-5 rounded-xl border border-dashed border-gray-300 p-4">
      <Text className="mb-3 text-base font-bold text-gray-900">Add banner</Text>
      <Pressable onPress={pick} disabled={busy} className="aspect-[20/9] w-full items-center justify-center overflow-hidden rounded-lg bg-gray-100">
        {image ? (
          <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <>
            <View className="absolute inset-0">
              <ImagePlaceholder />
            </View>
            <View className="rounded-full bg-white/90 px-3 py-1.5">
              <Text className="text-xs font-semibold text-primary-800">Tap to choose a wide image (≈ 20:9)</Text>
            </View>
          </>
        )}
      </Pressable>
      <View className="mt-3">
        <TextField label="Link (optional)" placeholder="https://…" autoCapitalize="none" keyboardType="url" value={link} onChangeText={setLink} />
      </View>
      <Button title="Add banner" disabled={!image} loading={busy} onPress={save} />
    </View>
  );
}

export default function AdminBannersScreen() {
  const list = useAsyncList(useCallback(() => listAllBanners(), []));

  const guard = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      Alert.alert('Action failed', errorMessage(e));
    }
    void list.retry();
  };

  const remove = (b: Banner) =>
    Alert.alert('Delete banner?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => guard(() => deleteBanner(b.id)) },
    ]);

  return (
    <Screen>
      <ScreenHeader title="Banners" back />
      <SimpleList
        {...list}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(b) => b.id}
        header={<AddBanner existing={list.items} onAdded={list.retry} />}
        empty={{ title: 'No banners yet', message: 'Active banners show on the Home screen.' }}
        renderItem={(b) => {
          const i = list.items.findIndex((x) => x.id === b.id);
          return (
            <View className="mb-3 overflow-hidden rounded-xl border border-gray-100 bg-white">
              <Image source={{ uri: b.image }} style={{ width: '100%', aspectRatio: 20 / 9, opacity: b.isActive ? 1 : 0.4 }} contentFit="cover" />
              <View className="flex-row items-center p-3">
                <Switch value={b.isActive} onValueChange={(v) => guard(() => setBannerActive(b.id, v))} trackColor={{ true: colors.primary }} />
                <Text className="ml-2 flex-1 text-xs text-gray-500" numberOfLines={1}>
                  {b.link || 'No link'}
                </Text>
                <Pressable accessibilityLabel="Move up" disabled={i === 0} hitSlop={8} onPress={() => guard(() => moveBanner(list.items, i, -1))} className="p-1.5">
                  <Ionicons name="arrow-up" size={20} color={i === 0 ? '#D1D5DB' : colors.text} />
                </Pressable>
                <Pressable
                  accessibilityLabel="Move down"
                  disabled={i === list.items.length - 1}
                  hitSlop={8}
                  onPress={() => guard(() => moveBanner(list.items, i, 1))}
                  className="p-1.5">
                  <Ionicons name="arrow-down" size={20} color={i === list.items.length - 1 ? '#D1D5DB' : colors.text} />
                </Pressable>
                <Pressable accessibilityLabel="Delete banner" hitSlop={8} onPress={() => remove(b)} className="p-1.5">
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </Screen>
  );
}
