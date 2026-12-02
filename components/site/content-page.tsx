import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getMediaRef } from '@/lib/data/media'
import { getPublishedPage, getSettings, type PublishedPage } from '@/lib/data/public'
import { isLocale, type Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { buildMetadata, localePath } from '@/lib/seo'
import { seoDescription, seoTitle } from '@/lib/seo/effective'
import { pick } from '@/lib/utils'
import { Breadcrumbs, type Crumb } from './breadcrumbs'
import { PageSections } from './sections'

/** Validates the [locale] route parameter; unknown locales are 404s. */
export async function resolveLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return locale
}

export function pageTitle(page: Pick<PublishedPage, 'titleEn' | 'titleTh'>, locale: Locale) {
  return pick(locale, page.titleEn, page.titleTh)
}

/** Metadata for a CMS page, built from the published snapshot (SEO fields fall back to title/description). */
export async function cmsPageMetadata(key: string, params: Promise<{ locale: string }>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const [page, settings] = await Promise.all([getPublishedPage(key), getSettings()])
  if (!page) notFound()
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const src = { nameEn: page.titleEn, nameTh: page.titleTh, seoTitleEn: page.seoTitleEn, seoTitleTh: page.seoTitleTh, seoDescriptionEn: page.seoDescriptionEn, seoDescriptionTh: page.seoDescriptionTh, textEn: page.descriptionEn, textTh: page.descriptionTh }
  const title = seoTitle(locale, src, { en: settings.companyNameEn, th: settings.companyNameTh })
  const description = seoDescription(locale, src)
  const image = (page.ogImageId ? await getMediaRef(page.ogImageId) : null) ?? settings.defaultOgImage
  return buildMetadata({ locale, path: page.path, title, description, companyName: company, image, noindex: page.noindex })
}

/**
 * Renders a published CMS page. Breadcrumbs are placed inside the page header section when the page
 * starts with one, otherwise above the first section.
 */
export async function CmsPage({ pageKey, locale, extraCrumbs }: { pageKey: string; locale: Locale; extraCrumbs?: Crumb[] }) {
  const page = await getPublishedPage(pageKey)
  if (!page) notFound()
  const dict = getDictionary(locale)
  const isHome = page.path === '/'
  const crumbs: Crumb[] | undefined = isHome ? undefined : [...(extraCrumbs ?? []), { label: pageTitle(page, locale) }]
  const first = page.sections[0]?.type
  const headerHandlesCrumbs = first === 'pageHeader' || first === 'hero'
  return (
    <>
      {crumbs && !headerHandlesCrumbs ? (
        <div className="container-site pt-8">
          <Breadcrumbs items={crumbs} locale={locale} label={dict.breadcrumb} homeLabel={dict.home} />
        </div>
      ) : null}
      <PageSections sections={page.sections} locale={locale} breadcrumbs={headerHandlesCrumbs ? crumbs : undefined} sourcePath={localePath(locale, page.path)} />
    </>
  )
}
