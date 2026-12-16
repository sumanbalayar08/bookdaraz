import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { en, type TKey } from './en';
import { ne } from './ne';

export type Lang = 'en' | 'ne';
export type { TKey };

const DICTS: Record<Lang, Record<TKey, string>> = { en, ne };
const STORAGE_KEY = 'bookbazar.lang';

// Current language for non-React callers (e.g. error mapping in services).
let currentLang: Lang = 'en';

function format(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Translate outside React (services). Components should use useT() so they re-render on change. */
export function tr(key: TKey, vars?: Record<string, string | number>): string {
  return format(DICTS[currentLang][key] ?? en[key], vars);
}

interface LanguageState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  // Restore the saved choice (default English).
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'en' || v === 'ne') {
          currentLang = v;
          setLangState(v);
        }
      })
      .catch(() => undefined);
  }, []);

  const setLang = useCallback((l: Lang) => {
    currentLang = l;
    setLangState(l);
    AsyncStorage.setItem(STORAGE_KEY, l).catch(() => undefined);
  }, []);

  const value = useMemo<LanguageState>(
    () => ({ lang, setLang, t: (key, vars) => format(DICTS[lang][key] ?? en[key], vars) }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}

export function useT() {
  return useLanguage().t;
}
