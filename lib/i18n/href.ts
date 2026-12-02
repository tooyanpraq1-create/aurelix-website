import type { Locale } from './config'

/**
 * Turns a stored link into a URL for the current language.
 * Internal links are stored without a language prefix ("/products") and get one ("/th/products").
 */
export function localizeHref(locale: Locale, href: string | null | undefined): string | null {
  if (!href) return null
  if (href.startsWith('/media/')) return href
  if (href.startsWith('/') && !href.startsWith('//')) {
    if (href === '/') return `/${locale}`
    if (href.startsWith('/?') || href.startsWith('/#')) return `/${locale}${href.slice(1)}`
    return `/${locale}${href}`
  }
  if (href.startsWith('#') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('tel:')) return href
  return null
}

export function isExternalHref(href: string) {
  return href.startsWith('https://')
}
