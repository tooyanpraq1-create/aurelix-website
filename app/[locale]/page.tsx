import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'
import { getSettings } from '@/lib/data/public'
import { absoluteUrl, jsonLd, localePath } from '@/lib/seo'
import { pick } from '@/lib/utils'

export function generateMetadata({ params }: PageProps<'/[locale]'>) {
  return cmsPageMetadata('home', params)
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = await resolveLocale(params)
  const settings = await getSettings()
  const name = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url: absoluteUrl(localePath(locale, '/')),
    ...(settings.logo ? { logo: absoluteUrl(settings.logo.url) } : {}),
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    sameAs: [settings.socialLinkedin, settings.socialYoutube, settings.socialFacebook].filter(Boolean),
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    url: absoluteUrl(localePath(locale, '/')),
    inLanguage: locale,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl(localePath(locale, '/search'))}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd([organization, website])} />
      <CmsPage pageKey="home" locale={locale} />
    </>
  )
}
