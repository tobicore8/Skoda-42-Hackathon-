import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { L10n } from '../../shared/types';
import cs from './locales/cs.json';
import en from './locales/en.json';

export type Locale = 'en' | 'cs';
export type MessageKey = keyof typeof en;

const messages: Record<Locale, Partial<Record<MessageKey, string>>> = { en, cs };
const STORAGE_KEY = 'locale';

export const isLocale = (value: unknown): value is Locale => value === 'en' || value === 'cs';

/** Saved choice first, then the browser language, then English. */
export function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // storage can be blocked, fall through to the browser language
  }
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('cs') ? 'cs' : 'en';
}

/** UI text by key. Falls back to English and warns in dev when a Czech key is missing. */
export function translate(locale: Locale, key: MessageKey): string {
  const text = messages[locale][key];
  if (text !== undefined) return text;
  if (import.meta.env?.DEV) console.warn(`[i18n] missing "${locale}" text for key "${key}"`);
  return en[key];
}

/** Picks a language from a content field, English when the other one is empty. */
export const pick = (locale: Locale, value: L10n): string => value[locale] || value.en;

interface I18n {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
  l10n: (value: L10n) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // choice just won't persist
    }
  }, []);

  const value = useMemo<I18n>(
    () => ({ locale, setLocale, t: (key) => translate(locale, key), l10n: (v) => pick(locale, v) }),
    [locale, setLocale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useT must be used inside <I18nProvider>');
  return ctx;
}

export function LanguageSwitch() {
  const { locale, setLocale, t } = useT();
  return (
    <div className="lang-switch" role="group" aria-label={t('lang.label')}>
      {(['en', 'cs'] as const).map((code) => (
        <button
          key={code}
          type="button"
          className="button secondary small"
          aria-pressed={locale === code}
          lang={code}
          onClick={() => setLocale(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
