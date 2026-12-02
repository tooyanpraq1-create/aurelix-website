import type { Locale } from '@/lib/i18n/config'

/** Picks the Thai value when available, otherwise falls back to English. */
export function pick(locale: Locale, en: string | null | undefined, th: string | null | undefined): string {
  if (locale === 'th' && th && th.trim()) return th
  return en ?? ''
}

/** Generic localized field reader for `{ nameEn, nameTh }` style records. */
export function loc<T extends Record<string, unknown>>(record: T, field: string, locale: Locale): string {
  const en = record[`${field}En`] as string | undefined
  const th = record[`${field}Th`] as string | undefined
  return pick(locale, en, th)
}

/** Localized text stored inside JSON section content: `{ en: '…', th: '…' }`. */
export type LText = { en: string; th: string }
export function lt(value: LText | string | null | undefined, locale: Locale): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  return pick(locale, value.en, value.th)
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function formatDate(date: Date | string | null | undefined, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Bangkok',
    ...opts,
  }).format(d)
}

export function formatDateTime(date: Date | string | null | undefined) {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
    timeZoneName: 'short',
  }).format(d)
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function lines(text: string | null | undefined): string[] {
  return (text ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
}

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function truncate(text: string, max: number) {
  if (text.length <= max) return text
  return text.slice(0, max - 1).trimEnd() + '…'
}
