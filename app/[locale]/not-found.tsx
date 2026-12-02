import type { Metadata } from 'next'
import { NotFoundView } from '@/components/site/status-views'
import { getSettings } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { pick } from '@/lib/utils'

/**
 * Title of the 404 page (browser tab, screen readers). The not-found boundary receives the params of its
 * segment for metadata, so the title follows the language in the URL. Next adds noindex for 404 responses.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params
  const locale = isLocale(raw) ? raw : 'en'
  const settings = await getSettings()
  return { title: `${getDictionary(locale).notFoundTitle} | ${pick(locale, settings.companyNameEn, settings.companyNameTh)}` }
}

/** Rendered for notFound() inside /[locale]; the language comes from the URL segment. */
export default function NotFound() {
  return <NotFoundView />
}
