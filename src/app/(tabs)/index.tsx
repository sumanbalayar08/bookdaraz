import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { BannerCarousel } from '@/components/BannerCarousel';
import { BookCard, BookCardSkeleton } from '@/components/BookCard';
import { CategoryTile } from '@/components/CategoryTile';
import { LocationFilter } from '@/components/LocationFilter';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { GradientBg, HeroBooksArt, LogoMark } from '@/components/svg';
import { Text } from '@/components/Text';
import { VerifyEmailBanner } from '@/components/VerifyEmail';
import { ErrorState, SectionHeader } from '@/components/ui';
import { colors } from '@/constants/theme';
import { useProfile } from '@/hooks/useAuth';
import { useCategories } from '@/hooks/useCategories';
import { useT, type TKey } from '@/i18n';
import { listActiveBanners } from '@/services/banners';
import { fetchFeaturedBooks, fetchNewBooks, fetchPopularBooks } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import type { Banner, Book } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface HomeData {
  banners: Banner[];
  featured: Book[];
  popular: Book[];
  fresh: Book[];
}

/** Card width for rails: ~2.3 cards visible on phones, more on tablets. */
function useRailCardWidth() {
  const { width } = useWindowDimensions();
  const content = Math.min(width, 768) - 32;
  return Math.max(140, Math.min(180, Math.round(content / 2.3)));
}

function greetingKey(): TKey {
  const h = new Date().getHours();
  if (h < 12) return 'home.morning';
  if (h < 17) return 'home.afternoon';
  return 'home.evening';
}

function BookRail({ title, subtitle, books, loading, onSeeAll }: { title: string; subtitle?: string; books: Book[]; loading: boolean; onSeeAll?: () => void }) {
  const t = useT();
  const cardWidth = useRailCardWidth();
  if (!loading && books.length === 0) return null;
  return (
    <View>
      <SectionHeader title={title} action={onSeeAll ? t('common.seeAll') : undefined} onAction={onSeeAll} />
      {subtitle && <Text className="-mt-2 mb-3 text-xs text-gray-500">{subtitle}</Text>}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + 12}
        contentContainerStyle={{ gap: 12, paddingRight: 16, paddingBottom: 6 }}>
        {loading
          ? Array.from({ length: 3 }, (_, i) => <BookCardSkeleton key={i} width={cardWidth} />)
          : books.map((b) => <BookCard key={b.id} book={b} width={cardWidth} />)}
      </ScrollView>
    </View>
  );
}

/** Default hero shown when the admin hasn't added banners yet. */
function HeroCard({ onBrowse, onSell }: { onBrowse: () => void; onSell: () => void }) {
  const t = useT();
  const { width } = useWindowDimensions();
  // Shrink the art on narrow phones so the headline and buttons keep their room; hide it on very small ones.
  const artWidth = width < 350 ? 0 : width < 400 ? 104 : 128;
  return (
    <View className="mt-4 overflow-hidden rounded-3xl" style={{ minHeight: 168 }}>
      <GradientBg from="#0F766E" to="#14B8A6" radius={24} />
      <View className="flex-row items-center p-5">
        <View className="flex-1 pr-2">
          <Text className="text-[11px] font-bold uppercase tracking-wider text-primary-100">{t('home.heroTag')}</Text>
          <Text className="mt-1.5 text-xl font-extrabold leading-7 text-white">{t('home.heroTitle')}</Text>
          <Text className="mt-1 text-xs leading-4 text-primary-50/90">{t('home.heroSub')}</Text>
          <View className="mt-4 flex-row flex-wrap gap-2">
            <Pressable onPress={onBrowse} className="rounded-full bg-white px-4 py-2 active:opacity-80">
              <Text className="text-xs font-bold text-primary-800">{t('home.browse')}</Text>
            </Pressable>
            <Pressable onPress={onSell} className="rounded-full border border-white/60 px-4 py-2 active:opacity-80">
              <Text className="text-xs font-bold text-white">{t('home.sellBook')}</Text>
            </Pressable>
          </View>
        </View>
        {artWidth > 0 && <HeroBooksArt width={artWidth} />}
      </View>
    </View>
  );
}

function QuickAction({ icon, label, hint, tint, onPress }: { icon: IconName; label: string; hint: string; tint: { bg: string; fg: string }; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-1 rounded-2xl active:opacity-80 border border-gray-100 bg-white p-3 shadow-sm shadow-black/5">
      <View style={{ backgroundColor: tint.bg }} className="h-10 w-10 items-center justify-center rounded-xl">
        <Ionicons name={icon} size={20} color={tint.fg} />
      </View>
      <Text className="mt-2 text-sm font-bold text-gray-900">{label}</Text>
      <Text className="text-[11px] text-gray-500" numberOfLines={1}>
        {hint}
      </Text>
    </Pressable>
  );
}

function RentPromo({ onPress }: { onPress: () => void }) {
  const t = useT();
  return (
    <Pressable onPress={onPress} className="mt-8 flex-row items-center rounded-2xl bg-amber-50 p-4 active:opacity-80">
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
        <Ionicons name="time" size={24} color="#B45309" />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-sm font-bold text-amber-950">{t('home.promoTitle')}</Text>
        <Text className="mt-0.5 text-xs text-amber-800">{t('home.promoBody')}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#B45309" />
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useT();
  const profile = useProfile();
  const { categories } = useCategories();
  const [data, setData] = useState<HomeData>({ banners: [], featured: [], popular: [], fresh: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((results: PromiseSettledResult<unknown>[]) => {
    const [banners, featured, popular, fresh] = results as [
      PromiseSettledResult<Banner[]>,
      PromiseSettledResult<Book[]>,
      PromiseSettledResult<Book[]>,
      PromiseSettledResult<Book[]>,
    ];
    const val = <T,>(r: PromiseSettledResult<T[]>) => (r.status === 'fulfilled' ? r.value : []);
    setData({ banners: val(banners), featured: val(featured), popular: val(popular), fresh: val(fresh) });
    setError(fresh.status === 'rejected' ? errorMessage(fresh.reason) : null);
    setLoading(false);
    setRefreshing(false);
  }, []);

  // Sections load in parallel; one failing section doesn't blank the others.
  const fetchAll = () => Promise.allSettled([listActiveBanners(), fetchFeaturedBooks(), fetchPopularBooks(), fetchNewBooks()]);

  useEffect(() => {
    let alive = true;
    void fetchAll().then((r) => alive && apply(r));
    return () => {
      alive = false;
    };
  }, [apply]);

  const load = useCallback(() => fetchAll().then(apply), [apply]);

  const goBuy = (params?: { q?: string; category?: string }) => router.navigate({ pathname: '/buy', params });
  const firstName = profile.name.split(' ')[0];

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }>
        {/* Header */}
        <View className="flex-row items-center pb-4 pt-3">
          <LogoMark size={40} />
          <View className="ml-3 flex-1">
            <Text className="text-xs font-medium text-gray-500">{t(greetingKey())},</Text>
            <Text className="text-lg font-extrabold text-gray-900" numberOfLines={1}>
              {firstName} 👋
            </Text>
          </View>
          <Pressable accessibilityLabel={t('tab.profile')} onPress={() => router.navigate('/profile')} className="rounded-full active:opacity-70">
            <Avatar uri={profile.photoURL} size={40} />
          </Pressable>
        </View>

        <SearchBar value="" onPress={() => goBuy()} placeholder={t('home.search')} />
        {/* Shortcut: picking a place opens Buy with that filter applied. */}
        <View className="mt-3">
          <LocationFilter
            value={null}
            onChange={(v) =>
              router.navigate({
                pathname: '/buy',
                params: v ? { place: v.districts.join(','), placeKind: v.kind, placeAt: String(Date.now()) } : { placeAt: String(Date.now()) },
              })
            }
          />
        </View>
        <VerifyEmailBanner />

        {data.banners.length > 0 ? (
          <BannerCarousel banners={data.banners} />
        ) : (
          <HeroCard onBrowse={() => goBuy()} onSell={() => router.navigate('/sell')} />
        )}

        <View className="mt-5 flex-row gap-3">
          <QuickAction icon="bag-handle-outline" label={t('home.qa.buy')} hint={t('home.qa.buyHint')} tint={{ bg: '#E0F2FE', fg: '#0369A1' }} onPress={() => goBuy()} />
          <QuickAction icon="pricetag-outline" label={t('home.qa.sell')} hint={t('home.qa.sellHint')} tint={{ bg: '#CCFBF1', fg: '#0F766E' }} onPress={() => router.navigate('/sell')} />
          <QuickAction icon="time-outline" label={t('home.qa.rent')} hint={t('home.qa.rentHint')} tint={{ bg: '#FEF3C7', fg: '#B45309' }} onPress={() => router.navigate('/rent')} />
        </View>

        {categories.length > 0 && (
          <>
            <SectionHeader title={t('home.categories')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingRight: 16 }}>
              {categories.map((c) => (
                <CategoryTile key={c.id} category={c} onPress={() => goBuy({ category: c.id })} />
              ))}
            </ScrollView>
          </>
        )}

        {error && !loading && data.fresh.length === 0 ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <BookRail title={t('home.featured')} subtitle={t('home.featuredSub')} books={data.featured} loading={loading} />
            <BookRail title={t('home.popular')} books={data.popular} loading={loading} />
            <RentPromo onPress={() => router.navigate('/rent')} />
            <BookRail title={t('home.new')} books={data.fresh} loading={loading} onSeeAll={() => goBuy()} />
            {!loading && data.fresh.length === 0 && (
              <View className="mt-8 items-center rounded-2xl bg-gray-50 px-6 py-8">
                <Text className="text-center text-base font-bold text-gray-900">{t('home.emptyTitle')}</Text>
                <Text className="mt-1 text-center text-sm text-gray-500">{t('home.emptyBody')}</Text>
                <Pressable onPress={() => router.navigate('/sell')} className="mt-4 rounded-full bg-primary-700 px-5 py-2.5 active:opacity-80">
                  <Text className="text-sm font-bold text-white">{t('home.listBook')}</Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
