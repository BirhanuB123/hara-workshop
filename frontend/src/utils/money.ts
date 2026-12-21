import amTranslations from '../locales/am.json';
import type { Language } from '../store/languageStore';

/**
 * Every price on the public site goes through here, so the format is defined in
 * one place instead of being concatenated at each call site.
 *
 * English puts the currency code first — "ETB 65,000". Amharic convention puts
 * the amount first and the unit after it — "65,000 ብር" — which is how a price is
 * read aloud in Addis. The Amharic unit is taken from the locale file (the
 * existing `common.etb` string), not invented here.
 *
 * Set AMHARIC_SUFFIXED to false to use "ETB 65,000" in both languages.
 */
export const AMHARIC_SUFFIXED = true;

const ETB_AM: string = (amTranslations as { common?: { etb?: string } }).common?.etb ?? 'ብር';

/**
 * Digits stay Western (1, 2, 3) in both languages: Ethiopic numerals are not
 * used for prices, and the catalog, invoices and the Telegram messages the
 * workshop sends all use Western digits already.
 */
export const formatETB = (value: number | string | null | undefined, language: Language = 'en'): string => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const amount = n.toLocaleString('en-US');
  return language === 'am' && AMHARIC_SUFFIXED ? `${amount} ${ETB_AM}` : `ETB ${amount}`;
};
