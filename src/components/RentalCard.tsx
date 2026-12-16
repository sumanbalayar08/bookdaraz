import { Image } from 'expo-image';
import { memo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { RENTAL_STATUS } from '@/constants/labels';
import { useLanguage, type Lang } from '@/i18n';
import { formatNPR } from '@/lib/format';
import type { Rental } from '@/types';

import { BookPlaceholder } from './svg';
import { Badge, Row } from './ui';
import { Text } from '@/components/Text';

/** Short date in the app language (ne-NP → Nepali month names/digits where the device supports it). */
export const formatDate = (ts?: { toDate: () => Date } | null, lang: Lang = 'en') =>
  ts ? ts.toDate().toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

interface RentalCardProps {
  rental: Rental;
  /** Viewer's id, to label the role ("You rented" / "Rented from you"). Omit in admin. */
  viewerId?: string;
  children?: ReactNode;
}

function RentalCardBase({ rental: r, viewerId, children }: RentalCardProps) {
  const { t, lang } = useLanguage();
  const status = RENTAL_STATUS[r.status];
  const [now] = useState(() => Date.now());
  const overdue = r.status === 'active' && r.dueDate && r.dueDate.toMillis() < now;
  const role = viewerId ? (r.renterId === viewerId ? t('rental.from', { name: r.ownerName }) : t('rental.rentedBy', { name: r.renterName })) : `${r.renterName} ← ${r.ownerName}`;

  return (
    <View className="mb-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm shadow-black/5">
      <View className="flex-row">
        <View className="h-20 w-14 overflow-hidden rounded-md bg-gray-100">
          {r.bookImage ? <Image source={{ uri: r.bookImage }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <BookPlaceholder />}
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-sm font-semibold text-gray-900" numberOfLines={2}>
            {r.bookTitle}
          </Text>
          <Text className="mt-0.5 text-xs text-gray-500" numberOfLines={1}>
            {role}
          </Text>
          <View className="mt-1.5 flex-row flex-wrap gap-2">
            <Badge label={t(status.key)} tone={status.tone} />
            {overdue && <Badge label={t('rental.overdue')} tone="red" />}
          </View>
        </View>
      </View>
      <View className="mt-3 border-t border-gray-100 pt-2">
        <Row label={t('rental.fee')} value={t('rental.feeValue', { fee: formatNPR(r.rentFee), days: r.rentPeriodDays })} />
        <Row label={t('rental.deposit')} value={formatNPR(r.depositAmount)} />
        {r.startDate && <Row label={t('rental.started')} value={formatDate(r.startDate, lang)} />}
        {r.dueDate && <Row label={t('rental.due')} value={formatDate(r.dueDate, lang)} />}
        {r.status === 'returned' && (
          <>
            <Row label={t('rental.returned')} value={formatDate(r.returnedAt, lang)} />
            <Row label={t('rental.lateDays')} value={String(r.lateDays ?? 0)} />
            <Row label={t('rental.penalty')} value={formatNPR(r.penaltyTotal ?? 0)} />
            <Row label={t('rental.refunded')} value={formatNPR(r.refundAmount ?? 0)} bold />
            {!!r.extraDue && <Row label={t('rental.extraDue')} value={formatNPR(r.extraDue)} bold />}
          </>
        )}
      </View>
      {(r.status === 'active' || r.status === 'returned') && (
        <View className="mt-2 border-t border-gray-100 pt-2">
          <Text className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">{t('rental.payments')}</Text>
          <PayRow label={t('pay.rentFee')} done={!!r.rentFeeReceived} doneLabel={t('pay.received')} pendingLabel={t('pay.pending')} />
          <PayRow label={t('pay.deposit')} done={!!r.depositReceived} doneLabel={t('pay.received')} pendingLabel={t('pay.pending')} />
          {r.status === 'returned' && (r.refundAmount ?? 0) > 0 && (
            <PayRow
              label={t('pay.refund')}
              done={!!r.depositRefundedAt}
              doneLabel={t('pay.refunded', { date: formatDate(r.depositRefundedAt ?? undefined, lang) })}
              pendingLabel={t('pay.pending')}
            />
          )}
          {r.status === 'returned' && (r.extraDue ?? 0) > 0 && (
            <PayRow label={t('pay.extra')} done={!!r.extraDueCollected} doneLabel={t('pay.collected')} pendingLabel={t('pay.pending')} />
          )}
        </View>
      )}
      {children}
    </View>
  );
}

/** One payment line: label on the left, green (done) / amber (pending) badge on the right. */
function PayRow({ label, done, doneLabel, pendingLabel }: { label: string; done: boolean; doneLabel: string; pendingLabel: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-1.5">
      <Text className="shrink text-sm text-gray-500">{label}</Text>
      <View className="shrink">
        <Badge label={done ? doneLabel : pendingLabel} tone={done ? 'green' : 'amber'} />
      </View>
    </View>
  );
}

export const RentalCard = memo(RentalCardBase);
