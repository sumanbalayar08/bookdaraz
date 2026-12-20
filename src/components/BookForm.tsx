import Ionicons from '@expo/vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { z } from 'zod';

import { districtName } from '@/constants/districts';
import { CONDITIONS } from '@/constants/labels';
import { hasUniversity, LEVELS, UNIVERSITIES } from '@/constants/levels';
import { colors } from '@/constants/theme';
import { useCategories } from '@/hooks/useCategories';
import { useLanguage, useT } from '@/i18n';
import { formatNPR } from '@/lib/format';
import type { BookInput, Photo } from '@/services/books';
import type { Book, BookLevel } from '@/types';

import { CategoryChips } from './CategoryChips';
import { DistrictPicker } from './DistrictPicker';
import { PhotoPicker } from './PhotoPicker';
import { Button, Chip, InfoNotice, TextField } from './ui';
import { Text } from '@/components/Text';

type T = ReturnType<typeof useT>;

const money = (label: string, t: T) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, t('form.err.whole', { label }))
    .refine((v) => Number(v) > 0, t('form.err.positive', { label }));

const makeSchema = (t: T) =>
  z
    .object({
      title: z.string().trim().min(2, t('form.err.title')).max(120),
      author: z.string().trim().min(2, t('form.err.author')).max(80),
      categoryId: z.string().min(1, t('form.err.category')),
      description: z.string().trim().min(10, t('form.err.description')).max(1000),
      condition: z.enum(['new', 'like_new', 'good', 'fair']),
      level: z.string().min(1, t('form.err.level')),
      university: z.string(),
      salePrice: money(t('book.price'), t),
      isForSale: z.boolean(),
      isForRent: z.boolean(),
      rentFee: z.string().trim(),
      rentPeriodDays: z.string().trim(),
      district: z.string().min(1, t('form.err.district')),
      area: z.string().trim().max(60, t('form.err.area')),
      // Nepali mobile: 98XXXXXXXX / 97XXXXXXXX, optional +977 prefix.
      contactPhone: z
        .string()
        .trim()
        .refine((v) => /^(\+?977)?9[78]\d{8}$/.test(v.replace(/[\s-]/g, '')), t('form.err.phone')),
    })
    .superRefine((v, ctx) => {
      if (hasUniversity(v.level) && !v.university) {
        ctx.addIssue({ code: 'custom', path: ['university'], message: t('form.err.university') });
      }
      if (!v.isForSale && !v.isForRent) {
        ctx.addIssue({ code: 'custom', path: ['isForRent'], message: t('form.err.saleOrRent') });
      }
      if (v.isForRent) {
        if (!/^\d+$/.test(v.rentFee) || Number(v.rentFee) <= 0) {
          ctx.addIssue({ code: 'custom', path: ['rentFee'], message: t('form.err.rentFee') });
        }
        const days = Number(v.rentPeriodDays);
        if (!/^\d+$/.test(v.rentPeriodDays) || days < 1 || days > 365) {
          ctx.addIssue({ code: 'custom', path: ['rentPeriodDays'], message: t('form.err.period') });
        }
      }
    });

type FormValues = z.input<ReturnType<typeof makeSchema>>;

interface BookFormProps {
  initial?: Book;
  initialPhotos?: Photo[];
  /** Seller's saved number; kept apart from the book because it is private. */
  initialPhone?: string;
  submitLabel: string;
  onSubmit: (input: BookInput, photos: Photo[]) => Promise<void>;
}

export function BookForm({ initial, initialPhotos = [], initialPhone = '', submitLabel, onSubmit }: BookFormProps) {
  const { lang, t } = useLanguage();
  const schema = useMemo(() => makeSchema(t), [t]);
  const { categories } = useCategories();
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [pickingDistrict, setPickingDistrict] = useState(false);
  const [photoError, setPhotoError] = useState<string>();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initial?.title ?? '',
      author: initial?.author ?? '',
      categoryId: initial?.categoryId ?? '',
      description: initial?.description ?? '',
      condition: initial?.condition ?? 'good',
      level: initial?.level ?? '',
      university: initial?.university ?? '',
      salePrice: initial ? String(initial.salePrice) : '',
      isForSale: initial?.isForSale ?? true,
      isForRent: initial?.isForRent ?? false,
      rentFee: initial?.rentFee != null ? String(initial.rentFee) : '',
      rentPeriodDays: initial?.rentPeriodDays != null ? String(initial.rentPeriodDays) : '',
      district: initial?.district ?? '',
      area: initial?.area ?? '',
      contactPhone: initialPhone,
    },
  });

  const isForRent = useWatch({ control, name: 'isForRent' });
  const level = useWatch({ control, name: 'level' });
  const salePrice = useWatch({ control, name: 'salePrice' });

  const submit = handleSubmit(async (v) => {
    if (photos.length === 0) {
      setPhotoError(t('form.addPhoto'));
      return;
    }
    setPhotoError(undefined);
    const category = categories.find((c) => c.id === v.categoryId);
    await onSubmit(
      {
        title: v.title,
        author: v.author,
        categoryId: v.categoryId,
        categoryName: category?.name ?? initial?.categoryName ?? '',
        description: v.description,
        condition: v.condition,
        level: v.level as BookLevel,
        university: hasUniversity(v.level) ? v.university : undefined,
        salePrice: Number(v.salePrice),
        isForSale: v.isForSale,
        isForRent: v.isForRent,
        rentFee: v.isForRent ? Number(v.rentFee) : undefined,
        rentPeriodDays: v.isForRent ? Number(v.rentPeriodDays) : undefined,
        district: v.district,
        area: v.area,
        contactPhone: v.contactPhone.replace(/[\s-]/g, ''),
      },
      photos,
    );
  });

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <PhotoPicker photos={photos} onChange={setPhotos} error={photoError} />

        <Controller
          control={control}
          name="title"
          render={({ field }) => (
            <TextField label={t('form.title')} placeholder={t('form.titlePh')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.title?.message} />
          )}
        />
        <Controller
          control={control}
          name="author"
          render={({ field }) => (
            <TextField label={t('form.author')} placeholder={t('form.authorPh')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.author?.message} />
          )}
        />

        <Text className="mb-1.5 text-sm font-medium text-gray-700">{t('form.category')}</Text>
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <View className="mb-4">
              <CategoryChips categories={categories} selectedId={field.value || null} onSelect={(id) => field.onChange(id ?? '')} showAll={false} />
              {errors.categoryId && <Text className="mt-1 text-xs text-red-600">{errors.categoryId.message}</Text>}
            </View>
          )}
        />

        <Text className="mb-1.5 text-sm font-medium text-gray-700">{t('form.level')}</Text>
        <Controller
          control={control}
          name="level"
          render={({ field }) => (
            <View className="mb-4">
              <View className="flex-row flex-wrap gap-y-2">
                {LEVELS.map((l) => (
                  <Chip key={l.value} label={t(l.key)} selected={field.value === l.value} onPress={() => field.onChange(l.value)} />
                ))}
              </View>
              {errors.level && <Text className="mt-1 text-xs text-red-600">{errors.level.message}</Text>}
            </View>
          )}
        />

        {hasUniversity(level) && (
          <>
            <Text className="mb-1.5 text-sm font-medium text-gray-700">{t('form.university')}</Text>
            <Controller
              control={control}
              name="university"
              render={({ field }) => (
                <View className="mb-4">
                  <View className="flex-row flex-wrap gap-y-2">
                    {UNIVERSITIES.map((u) => (
                      <Chip key={u.id} label={u[lang]} selected={field.value === u.id} onPress={() => field.onChange(u.id)} />
                    ))}
                  </View>
                  {errors.university && <Text className="mt-1 text-xs text-red-600">{errors.university.message}</Text>}
                </View>
              )}
            />
          </>
        )}

        <Text className="mb-1.5 text-sm font-medium text-gray-700">{t('form.condition')}</Text>
        <Controller
          control={control}
          name="condition"
          render={({ field }) => (
            <View className="mb-4 flex-row flex-wrap gap-y-2">
              {CONDITIONS.map((c) => (
                <Chip key={c.value} label={t(c.key)} selected={field.value === c.value} onPress={() => field.onChange(c.value)} />
              ))}
            </View>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <TextField
              label={t('form.description')}
              placeholder={t('form.descriptionPh')}
              multiline
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.description?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="salePrice"
          render={({ field }) => (
            <TextField label={t('form.price')} placeholder={t('form.pricePh')} keyboardType="number-pad" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.salePrice?.message} />
          )}
        />

        <View className="mb-4 rounded-xl border border-gray-200 p-4">
          <Controller
            control={control}
            name="isForSale"
            render={({ field }) => (
              <View className="flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-base text-gray-900">{t('form.forSale')}</Text>
                <Switch value={field.value} onValueChange={field.onChange} trackColor={{ true: colors.primary }} />
              </View>
            )}
          />
          <View className="my-3 h-px bg-gray-100" />
          <Controller
            control={control}
            name="isForRent"
            render={({ field }) => (
              <View className="flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-base text-gray-900">{t('form.forRent')}</Text>
                <Switch value={field.value} onValueChange={field.onChange} trackColor={{ true: colors.primary }} />
              </View>
            )}
          />
          {errors.isForRent && <Text className="mt-2 text-xs text-red-600">{errors.isForRent.message}</Text>}

          {isForRent && (
            <View className="mt-4">
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Controller
                    control={control}
                    name="rentFee"
                    render={({ field }) => (
                      <TextField label={t('form.rentFee')} keyboardType="number-pad" value={field.value} onChangeText={field.onChange} error={errors.rentFee?.message} />
                    )}
                  />
                </View>
                <View className="flex-1">
                  <Controller
                    control={control}
                    name="rentPeriodDays"
                    render={({ field }) => (
                      <TextField label={t('form.period')} keyboardType="number-pad" value={field.value} onChangeText={field.onChange} error={errors.rentPeriodDays?.message} />
                    )}
                  />
                </View>
              </View>
              <TextField
                label={t('form.deposit')}
                editable={false}
                value={/^\d+$/.test(salePrice) ? formatNPR(Number(salePrice)) : '—'}
                hint={t('form.depositHint')}
              />
            </View>
          )}
        </View>

        <Text className="mb-1.5 text-[13px] font-semibold text-gray-700">{t('form.district')}</Text>
        <Controller
          control={control}
          name="district"
          render={({ field }) => (
            <View className="mb-4">
              <Pressable accessibilityRole="button" accessibilityLabel={t('form.district')} onPress={() => setPickingDistrict(true)} className="active:opacity-80">
                <View
                  className="flex-row items-center rounded-2xl border px-4 py-3.5"
                  style={{ backgroundColor: '#F9FAFB', borderColor: errors.district ? '#F87171' : colors.border }}>
                  <Ionicons name="location-outline" size={18} color={colors.textMuted} />
                  <Text className="ml-2 flex-1 text-[15px] font-medium" style={{ color: field.value ? colors.text : '#9CA3AF' }}>
                    {districtName(field.value, lang) || t('loc.choose')}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </View>
              </Pressable>
              {errors.district && <Text className="mt-1 text-xs text-red-600">{errors.district.message}</Text>}
              <DistrictPicker
                visible={pickingDistrict}
                selectedId={field.value || null}
                onSelect={(id) => field.onChange(id ?? '')}
                onClose={() => setPickingDistrict(false)}
              />
            </View>
          )}
        />
        <Controller
          control={control}
          name="area"
          render={({ field }) => (
            <TextField
              label={t('form.area')}
              placeholder={t('form.areaPh')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.area?.message}
              hint={t('form.areaHint')}
            />
          )}
        />

        <Controller
          control={control}
          name="contactPhone"
          render={({ field }) => (
            <TextField
              label={t('form.phone')}
              placeholder="98XXXXXXXX"
              keyboardType="phone-pad"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.contactPhone?.message}
              hint={t('form.phoneHint')}
            />
          )}
        />

        <View className="mb-4">
          <InfoNotice text={t('form.reviewNotice')} />
        </View>

        <Button title={submitLabel} onPress={submit} loading={isSubmitting} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
