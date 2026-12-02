import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArticleCard } from '@/components/site/cards'
import { cmsPageMetadata, pageTitle, resolveLocale } from '@/components/site/content-page'
import { buildHref, pageParam, Pagination, param } from '@/components/site/pagination'
import { loadSectionMedia, PageSections, sectionsExcept, sectionsOfType } from '@/components/site/sections'
import { getPublishedPage, listArticleCategoriesWithCounts, listPublicArticles } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { localePath, paginatedMetadata } from '@/lib/seo'
import { cx, pick } from '@/lib/utils'

const PAGE_SIZE = 9

// Reads searchParams (search, filters, paging), so it must render per request: the [locale] layout
// otherwise renders pages once and caches them, and that cached render cannot see the query string.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params, searchParams }: PageProps<'/[locale]/news'>) {
  const { locale } = await params
  const meta = await cmsPageMetadata('news', params)
  const sp = await searchParams
  // Category-filtered views repeat articles of the main listing: followed, but kept out of the index.
  if (param(sp.category)) return { ...meta, robots: { index: false, follow: true } }
  return paginatedMetadata(meta, pageParam(sp.page), getDictionary(isLocale(locale) ? locale : 'en').page)
}

export default async function NewsPage({ params, searchParams }: PageProps<'/[locale]/news'>) {
  const locale = await resolveLocale(params)
  const sp = await searchParams
  const categorySlug = param(sp.category, 80)
  const page = pageParam(sp.page)
  const [cmsPage, categories] = await Promise.all([getPublishedPage('news'), listArticleCategoriesWithCounts()])
  if (!cmsPage) notFound()
  const activeCategory = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined
  if (categorySlug && !activeCategory) notFound()
  const result = await listPublicArticles({ categorySlug: activeCategory?.slug, page, pageSize: PAGE_SIZE })
  if (page > result.pageCount) notFound()
  const dict = getDictionary(locale)
  const media = await loadSectionMedia(cmsPage.sections)
  const sourcePath = localePath(locale, cmsPage.path)
  const basePath = `/${locale}/news`
  const totalAll = categories.reduce((n, c) => n + c.count, 0)
  const tabs = [
    { slug: '', name: dict.allNews, count: totalAll },
    ...categories.filter((c) => c.count > 0).map((c) => ({ slug: c.slug, name: pick(locale, c.nameEn, c.nameTh), count: c.count })),
  ]
  const [featured, ...rest] = result.items
  const showFeatured = page === 1 && !activeCategory && featured

  return (
    <>
      <PageSections sections={sectionsOfType(cmsPage.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} breadcrumbs={[{ label: pageTitle(cmsPage, locale) }]} />
      <section className="bg-white pb-20 pt-10 md:pb-28 md:pt-14" aria-labelledby="news-heading">
        <div className="container-site">
          <h2 id="news-heading" className="sr-only">
            {dict.latestNews}
          </h2>
          <nav aria-label={dict.categories} className="scrollbar-none relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex min-w-max border-b border-titanium-200">
              {tabs.map((t) => {
                const current = (activeCategory?.slug ?? '') === t.slug
                return (
                  <li key={t.slug || 'all'}>
                    <Link
                      href={buildHref(basePath, { category: t.slug })}
                      aria-current={current ? 'page' : undefined}
                      className={cx(
                        '-mb-px flex min-h-12 items-center gap-2 border-b-2 px-4 text-[0.95rem] font-medium transition-colors',
                        current ? 'border-blue-600 text-graphite-950' : 'border-transparent text-titanium-600 hover:text-graphite-950',
                      )}
                    >
                      {t.name}
                      <span className="font-mono text-xs text-titanium-600">{t.count}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {result.items.length === 0 ? (
            <p className="mt-10 border border-dashed border-titanium-300 px-6 py-16 text-center text-titanium-600">{dict.noArticles}</p>
          ) : (
            <>
              {showFeatured ? (
                <div className="mt-12 border-b border-titanium-200 pb-14">
                  <ArticleCard article={featured} locale={locale} dict={dict} featured />
                </div>
              ) : null}
              <ul className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
                {(showFeatured ? rest : result.items).map((a) => (
                  <li key={a.id}>
                    <ArticleCard article={a} locale={locale} dict={dict} />
                  </li>
                ))}
              </ul>
            </>
          )}
          <Pagination page={result.page} pageCount={result.pageCount} path={basePath} params={{ category: activeCategory?.slug }} dict={dict} />
        </div>
      </section>
      <PageSections sections={sectionsExcept(cmsPage.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} />
    </>
  )
}
