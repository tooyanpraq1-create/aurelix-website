import type { Locale } from '@/lib/i18n/config'
import { pick } from '@/lib/utils'

/**
 * The single source of truth for the title and description search engines receive. Public pages
 * (generateMetadata) and the admin SEO overview both use these helpers, so the overview can never
 * drift from what the website actually outputs.
 */

/** Lengths most search engines show in full (guideline, measured in visible characters). */
export const SEO_LIMITS = { titleMax: 60, descriptionMin: 50, descriptionMax: 160 }

const segmenter = new Intl.Segmenter('th', { granularity: 'grapheme' })

/** Visible characters: Thai vowel and tone marks combine with their consonant and take no extra width. */
export function visibleLength(text: string) {
  let n = 0
  for (const _ of segmenter.segment(text)) n++
  return n
}

export type SeoSource = {
  nameEn: string
  nameTh: string
  /** Shown in brackets after the name when it fits, e.g. a product SKU. */
  qualifier?: string
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  /** Text used when no SEO description is set (summary, excerpt or description). */
  textEn: string
  textTh: string
}

/** Automatic title: the most complete variant that still fits in a search result. */
export function autoTitle(name: string, company: string, qualifier?: string) {
  const variants = [qualifier ? `${name} (${qualifier}) | ${company}` : '', `${name} | ${company}`, qualifier ? `${name} (${qualifier})` : '', name].filter(Boolean)
  return variants.find((v) => visibleLength(v) <= SEO_LIMITS.titleMax) ?? name
}

export function seoTitle(locale: Locale, src: SeoSource, company: { en: string; th: string }) {
  return pick(locale, src.seoTitleEn, src.seoTitleTh) || autoTitle(pick(locale, src.nameEn, src.nameTh), pick(locale, company.en, company.th), src.qualifier)
}

export function seoDescription(locale: Locale, src: SeoSource) {
  return pick(locale, src.seoDescriptionEn, src.seoDescriptionTh) || pick(locale, src.textEn, src.textTh)
}

/** Whether the Thai title/description are written in Thai, rather than inherited from the English fields. */
export function thaiCoverage(src: SeoSource) {
  return {
    title: src.seoTitleTh.trim() ? true : src.seoTitleEn.trim() ? false : !!src.nameTh.trim(),
    description: src.seoDescriptionTh.trim() ? true : src.seoDescriptionEn.trim() ? false : !!src.textTh.trim(),
  }
}
