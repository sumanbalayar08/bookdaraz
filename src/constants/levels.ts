import type { Lang, TKey } from '@/i18n';
import type { BookLevel } from '@/types';

export const LEVELS: { value: BookLevel; key: TKey }[] = [
  { value: 'school', key: 'level.school' },
  { value: 'plus2', key: 'level.plus2' },
  { value: 'bachelor', key: 'level.bachelor' },
  { value: 'master', key: 'level.master' },
  { value: 'phd', key: 'level.phd' },
  { value: 'none', key: 'level.none' },
];

/** Ids are stored on books; never change one once used. */
export const UNIVERSITIES: { id: string; en: string; ne: string }[] = [
  { id: 'tu', en: 'Tribhuvan (TU)', ne: 'त्रिभुवन (TU)' },
  { id: 'ku', en: 'Kathmandu (KU)', ne: 'काठमाडौं (KU)' },
  { id: 'pu', en: 'Purbanchal (PU)', ne: 'पूर्वाञ्चल (PU)' },
  { id: 'poku', en: 'Pokhara (PoU)', ne: 'पोखरा (PoU)' },
  { id: 'other', en: 'Other', ne: 'अन्य' },
];

/** University only applies to bachelor level and above. */
export const hasUniversity = (level: string | undefined) => level === 'bachelor' || level === 'master' || level === 'phd';

export const levelKey = (level: BookLevel | undefined) => LEVELS.find((l) => l.value === level)?.key;

export function universityName(book: { level?: BookLevel; university?: string | null }, lang: Lang): string {
  return hasUniversity(book.level) ? (UNIVERSITIES.find((u) => u.id === book.university)?.[lang] ?? '') : '';
}
