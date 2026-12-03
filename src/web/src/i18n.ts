// Minimal i18n for the scaffold. Issue #3 replaces this with a useT() hook and a language switch.
import type { L10n } from '../../shared/types';
import cs from './locales/cs.json';
import en from './locales/en.json';

export type Locale = 'en' | 'cs';
export type MessageKey = keyof typeof en;

const messages: Record<Locale, Partial<Record<MessageKey, string>>> = { en, cs };

export const locale: Locale =
  typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('cs') ? 'cs' : 'en';

/** UI text by key. Falls back to English when a Czech key is missing. */
export const t = (key: MessageKey): string => messages[locale][key] ?? en[key];

/** Picks the current language from a content field. */
export const l10n = (value: L10n): string => value[locale] || value.en;
