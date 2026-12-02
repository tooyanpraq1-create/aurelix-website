import '../globals.css'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { fontVariables } from '../fonts'
import { SiteFooter } from '@/components/site/footer'
import { DemoNotice, SiteHeader } from '@/components/site/header'
import { getNavigation, getSettings } from '@/lib/data/public'
import { isLocale, LOCALE_LABELS } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { siteUrl } from '@/lib/seo'
import { pick } from '@/lib/utils'

/**
 * Public website root layout. Pages are rendered on first request and cached; every admin change
 * calls revalidatePath('/', 'layout') so the next request renders fresh database content.
 */
export function generateStaticParams() {
  return []
}

export const viewport: Viewport = {
  themeColor: '#0b0d10',
  colorScheme: 'light',
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const settings = await getSettings()
  return {
    metadataBase: new URL(siteUrl()),
    applicationName: pick(locale, settings.companyNameEn, settings.companyNameTh),
    formatDetection: { telephone: false, email: false, address: false },
  }
}

export default async function PublicLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const [settings, headerNav, footerNav] = await Promise.all([getSettings(), getNavigation('header'), getNavigation('footer')])
  const dict = getDictionary(locale)
  return (
    <html lang={LOCALE_LABELS[locale].htmlLang} className={fontVariables}>
      <body id="top">
        <a href="#main" className="skip-link">
          {dict.skipToContent}
        </a>
        <DemoNotice settings={settings} locale={locale} />
        <SiteHeader settings={settings} nav={headerNav} locale={locale} dict={dict} />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter settings={settings} nav={footerNav} locale={locale} dict={dict} />
      </body>
    </html>
  )
}
