import { ScrollView } from 'react-native';

import { categoryName } from '@/constants/categories';
import { useLanguage } from '@/i18n';
import type { Category } from '@/types';

import { Chip } from './ui';

interface CategoryChipsProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  showAll?: boolean;
}

export function CategoryChips({ categories, selectedId, onSelect, showAll = true }: CategoryChipsProps) {
  const { lang, t } = useLanguage();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
      {showAll && <Chip label={t('common.all')} selected={selectedId === null} onPress={() => onSelect(null)} />}
      {categories.map((c) => (
        <Chip key={c.id} label={categoryName(c.id, c.name, lang)} selected={selectedId === c.id} onPress={() => onSelect(selectedId === c.id && showAll ? null : c.id)} />
      ))}
    </ScrollView>
  );
}
