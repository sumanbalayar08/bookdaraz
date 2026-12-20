import type { TKey } from '@/i18n';
import type { BookCondition, BookStatus, OrderStatus, RentalStatus } from '@/types';

type T = (key: TKey, vars?: Record<string, string | number>) => string;

export const CONDITIONS: { value: BookCondition; key: TKey }[] = [
  { value: 'new', key: 'cond.new' },
  { value: 'like_new', key: 'cond.like_new' },
  { value: 'good', key: 'cond.good' },
  { value: 'fair', key: 'cond.fair' },
];

/** Pass `t` from useT() so labels update when the language changes. */
export const conditionLabel = (c: BookCondition, t: T) => t(CONDITIONS.find((x) => x.value === c)?.key ?? 'cond.good');

type Tone = 'green' | 'amber' | 'red' | 'gray' | 'teal' | 'blue';

export const BOOK_STATUS: Record<BookStatus, { key: TKey; tone: Tone }> = {
  pending: { key: 'status.pending', tone: 'amber' },
  approved: { key: 'status.approved', tone: 'green' },
  rejected: { key: 'status.rejected', tone: 'red' },
  sold: { key: 'status.sold', tone: 'gray' },
};

export const RENTAL_STATUS: Record<RentalStatus, { key: TKey; tone: Tone }> = {
  requested: { key: 'rstatus.requested', tone: 'amber' },
  active: { key: 'rstatus.active', tone: 'teal' },
  returned: { key: 'rstatus.returned', tone: 'gray' },
  rejected: { key: 'rstatus.rejected', tone: 'red' },
};

export const ORDER_STATUS: Record<OrderStatus, { key: TKey; tone: Tone }> = {
  new: { key: 'ostatus.new', tone: 'amber' },
  confirmed: { key: 'ostatus.confirmed', tone: 'teal' },
  completed: { key: 'ostatus.completed', tone: 'green' },
  cancelled: { key: 'ostatus.cancelled', tone: 'red' },
};

export const TONE_CLASSES: Record<Tone, { bg: string; text: string }> = {
  green: { bg: 'bg-green-50', text: 'text-green-700' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700' },
  red: { bg: 'bg-red-50', text: 'text-red-700' },
  gray: { bg: 'bg-gray-100', text: 'text-gray-600' },
  teal: { bg: 'bg-primary-50', text: 'text-primary-700' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-700' },
};

export type { Tone };
