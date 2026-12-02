export const LOCALES = ['en', 'th'] as const
export type Locale = (typeof LOCALES)[number]
export const FALLBACK_LOCALE: Locale = 'en'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

export const LOCALE_LABELS: Record<Locale, { short: string; name: string; htmlLang: string; ogLocale: string }> = {
  en: { short: 'EN', name: 'English', htmlLang: 'en', ogLocale: 'en_US' },
  th: { short: 'TH', name: 'ไทย', htmlLang: 'th', ogLocale: 'th_TH' },
}
