import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

type McIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Icon + tint per category id (ids seeded in Firestore). Unknown ids fall back to `default`. */
const META: Record<string, { icon: McIcon; bg: string; fg: string }> = {
  academic: { icon: 'school-outline', bg: '#E0F2FE', fg: '#0369A1' },
  engineering: { icon: 'cog-outline', bg: '#EDE9FE', fg: '#6D28D9' },
  medical: { icon: 'stethoscope', bg: '#FEE2E2', fg: '#B91C1C' },
  fiction: { icon: 'drama-masks', bg: '#FCE7F3', fg: '#BE185D' },
  'non-fiction': { icon: 'lightbulb-on-outline', bg: '#FEF3C7', fg: '#B45309' },
  'nepali-literature': { icon: 'feather', bg: '#CCFBF1', fg: '#0F766E' },
  'competitive-exams': { icon: 'trophy-outline', bg: '#FFEDD5', fg: '#C2410C' },
  children: { icon: 'teddy-bear', bg: '#DCFCE7', fg: '#15803D' },
  other: { icon: 'dots-grid', bg: '#F3F4F6', fg: '#374151' },
};

export function categoryMeta(id: string) {
  return META[id] ?? META.other;
}

/** Nepali category names (Firestore docs only store the English `name`). */
const NE_NAMES: Record<string, string> = {
  academic: 'शैक्षिक',
  engineering: 'इन्जिनियरिङ',
  medical: 'मेडिकल',
  fiction: 'कथा/उपन्यास',
  'non-fiction': 'गैर-आख्यान',
  'nepali-literature': 'नेपाली साहित्य',
  'competitive-exams': 'प्रतियोगी परीक्षा',
  children: 'बालबालिका',
  other: 'अन्य',
};

/** Display name for a category in the current language; falls back to the English name from Firestore. */
export function categoryName(id: string, fallbackEnglish: string, lang: 'en' | 'ne') {
  return lang === 'ne' ? (NE_NAMES[id] ?? fallbackEnglish) : fallbackEnglish;
}
