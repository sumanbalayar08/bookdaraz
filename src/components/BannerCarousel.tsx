import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Linking, Pressable, ScrollView, View, useWindowDimensions, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import type { Banner } from '@/types';

const AUTO_SCROLL_MS = 4500;
const MAX_WIDTH = 768; // matches Screen's max-w-3xl
const GUTTER = 16;

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const { width: screenWidth } = useWindowDimensions();
  // Estimate first, then use the measured container width (accounts for landscape safe-area insets).
  const [measured, setMeasured] = useState<number | null>(null);
  const width = measured ?? Math.min(screenWidth, MAX_WIDTH) - GUTTER * 2;
  const height = Math.round(width * 0.45);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % banners.length;
        scrollRef.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, AUTO_SCROLL_MS);
    return () => clearInterval(timer);
  }, [banners.length, width]);

  if (banners.length === 0) return null;

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View className="mt-4" onLayout={(e: LayoutChangeEvent) => setMeasured(Math.round(e.nativeEvent.layout.width))}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        style={{ width, height, borderRadius: 16 }}>
        {banners.map((b) => (
          <Pressable
            key={b.id}
            disabled={!b.link}
            onPress={() => b.link && Linking.openURL(b.link).catch(() => undefined)}
            style={{ width, height }}>
            <Image source={{ uri: b.image }} style={{ width, height, borderRadius: 16 }} contentFit="cover" cachePolicy="memory-disk" />
          </Pressable>
        ))}
      </ScrollView>
      {banners.length > 1 && (
        <View className="mt-2 flex-row justify-center gap-1.5">
          {banners.map((b, i) => (
            <View key={b.id} className="h-1.5 rounded-full" style={{ width: i === index ? 16 : 6, backgroundColor: i === index ? '#0F766E' : '#D1D5DB' }} />
          ))}
        </View>
      )}
    </View>
  );
}
