'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  startTransition,
  type ReactNode,
} from 'react';

/** `bilingual` = current KO+EN mix; `english` = UI and chrome in full English (previous-style). */
export type AppLocale = 'bilingual' | 'english';

const STORAGE_KEY = 'korea-echo-locale';

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (v: AppLocale) => void;
  /** Shorthand for English UI mode. */
  isEnglish: boolean;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  // English-only mode: the Korean ('bilingual') UI is hidden for now. To re-enable,
  // set the default back to 'bilingual', allow 'bilingual' in the effect below, and
  // re-add <LanguageToggle /> in SiteHeader.
  const [locale, setLocaleState] = useState<AppLocale>('english');

  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s === 'english') {
        startTransition(() => setLocaleState(s));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLocale = useCallback((v: AppLocale) => {
    setLocaleState(v);
    try {
      localStorage.setItem(STORAGE_KEY, v);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      isEnglish: locale === 'english',
    }),
    [locale, setLocale]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: 'bilingual',
      setLocale: () => {},
      isEnglish: false,
    };
  }
  return ctx;
}
