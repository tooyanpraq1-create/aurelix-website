import { notFound } from 'next/navigation'
import { Catalog, parseSort } from '@/components/site/catalog'
import { cmsPageMetadata, pageTitle, resolveLocale } from '@/components/site/content-page'
import { pageParam, param } from '@/components/site/pagination'
import { loadSectionMedia, PageSections, sectionsExcept, sectionsOfType } from '@/components/site/sections'
import { getPublishedPage, listPublishedCategories } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { localePath, paginatedMetadata } from '@/lib/seo'

// Reads searchParams (search, filters, paging), so it must render per request: the [locale] layout
// otherwise renders pages once and caches them, and that cached render cannot see the query string.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params, searchParams }: PageProps<'/[locale]/products'>) {
  const { locale } = await params
  const meta = await cmsPageMetadata('products', params)
  const sp = await searchParams
  // Keyword result pages are useful for visitors but should not be indexed.
  if (param(sp.q)) return { ...meta, robots: { index: false, follow: true } }
  return paginatedMetadata(meta, pageParam(sp.page), getDictionary(isLocale(locale) ? locale : 'en').page)
}

export default async function ProductsPage({ params, searchParams }: PageProps<'/[locale]/products'>) {
  const locale = await resolveLocale(params)
  const sp = await searchParams
  const [page, categories] = await Promise.all([getPublishedPage('products'), listPublishedCategories()])
  if (!page) notFound()
  const dict = getDictionary(locale)
  const media = await loadSectionMedia(page.sections)
  const sourcePath = localePath(locale, page.path)
  return (
    <>
      <PageSections sections={sectionsOfType(page.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} breadcrumbs={[{ label: pageTitle(page, locale) }]} />
      <Catalog locale={locale} dict={dict} categories={categories} q={param(sp.q)} sort={parseSort(param(sp.sort))} page={pageParam(sp.page)} />
      <PageSections sections={sectionsExcept(page.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} />
    </>
  )
}
