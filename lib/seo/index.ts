import type { Metadata } from 'next'
import { LOCALES, LOCALE_LABELS, type Locale } from '@/lib/i18n/config'
import type { MediaRef } from '@/lib/data/media'
import { siteUrlFromEnv } from '@/lib/runtime-env'
import { truncate } from '@/lib/utils'

/** Public address without a trailing slash (SITE_URL; on Vercel the production domain when it is not set). */
export function siteUrl() {
  return siteUrlFromEnv()
}

export function absoluteUrl(path: string) {
  return `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

/** Localized path: ('th', '/products') → '/th/products'; ('en', '/') → '/en'. */
export function localePath(locale: Locale, path: string) {
  const clean = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`
  return `/${locale}${clean}`
}

export type SeoInput = {
  locale: Locale
  /** Path without the locale prefix, e.g. "/products/ax-wm-0604". */
  path: string
  title: string
  description: string
  companyName: string
  image?: MediaRef | null
  imageAlt?: string
  noindex?: boolean
  type?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
}

export function buildMetadata(input: SeoInput): Metadata {
  const url = absoluteUrl(localePath(input.locale, input.path))
  const languages: Record<string, string> = {}
  for (const l of LOCALES) languages[LOCALE_LABELS[l].htmlLang] = absoluteUrl(localePath(l, input.path))
  languages['x-default'] = absoluteUrl(localePath('en', input.path))
  const description = truncate(input.description || '', 170)
  const images = input.image
    ? [
        {
          url: absoluteUrl(input.image.url),
          width: input.image.width ?? undefined,
          height: input.image.height ?? undefined,
          alt: input.imageAlt || input.title,
        },
      ]
    : undefined
  return {
    title: input.title,
    description,
    alternates: { canonical: url, languages },
    robots: input.noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: input.type ?? 'website',
      url,
      title: input.title,
      description,
      siteName: input.companyName,
      locale: LOCALE_LABELS[input.locale].ogLocale,
      alternateLocale: LOCALES.filter((l) => l !== input.locale).map((l) => LOCALE_LABELS[l].ogLocale),
      images,
      ...(input.type === 'article'
        ? { publishedTime: input.publishedTime ?? undefined, modifiedTime: input.modifiedTime ?? undefined }
        : {}),
    },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: input.title, description, images: images?.map((i) => i.url) },
  }
}

/**
 * Page 2 and later of a listing is a page of its own for search engines: it gets a self-referencing canonical
 * URL and language links with the same page number, and a distinct title. (Filtered views stay noindex.)
 */
export function paginatedMetadata(meta: Metadata, page: number, pageLabel: string): Metadata {
  if (page <= 1) return meta
  const withPage = <T,>(url: T): T => (typeof url === 'string' ? (`${url}?page=${page}` as T) : url)
  const alternates = meta.alternates ?? {}
  const languages = alternates.languages ? Object.fromEntries(Object.entries(alternates.languages).map(([k, v]) => [k, withPage(v)])) : undefined
  const title = typeof meta.title === 'string' ? `${meta.title} – ${pageLabel} ${page}` : meta.title
  return {
    ...meta,
    title,
    alternates: { ...alternates, canonical: withPage(alternates.canonical), languages },
    openGraph: meta.openGraph ? { ...meta.openGraph, url: withPage(meta.openGraph.url), title: typeof title === 'string' ? title : meta.openGraph.title } : meta.openGraph,
  }
}

/** JSON-LD must never break out of its <script> element. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026') }
}
