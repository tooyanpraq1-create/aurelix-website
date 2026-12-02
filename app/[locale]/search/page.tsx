import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArticleCard, ProductCard, ProjectCard } from '@/components/site/cards'
import { resolveLocale } from '@/components/site/content-page'
import { Breadcrumbs } from '@/components/site/breadcrumbs'
import { param } from '@/components/site/pagination'
import { getSettings, searchSite } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { buildMetadata } from '@/lib/seo'
import { pick } from '@/lib/utils'
import { SearchIcon } from '@/components/icons'

// Reads searchParams (search, filters, paging), so it must render per request: the [locale] layout
// otherwise renders pages once and caches them, and that cached render cannot see the query string.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[locale]/search'>): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const settings = await getSettings()
  const dict = getDictionary(locale)
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  return buildMetadata({ locale, path: '/search', title: `${dict.searchSite} | ${company}`, description: dict.searchPlaceholder, companyName: company, noindex: true })
}

export default async function SearchPage({ params, searchParams }: PageProps<'/[locale]/search'>) {
  const locale = await resolveLocale(params)
  const dict = getDictionary(locale)
  const q = param((await searchParams).q)
  const hasQuery = q.length >= 2
  const results = hasQuery ? await searchSite(q, locale) : { products: [], articles: [], projects: [] }
  const total = results.products.length + results.articles.length + results.projects.length

  return (
    <>
      <section className="on-dark relative isolate bg-graphite-950 text-white">
        <div aria-hidden="true" className="bg-grid-dark absolute inset-0 -z-10 opacity-70" />
        <div className="container-site py-14 md:py-20">
          <Breadcrumbs items={[{ label: dict.search }]} locale={locale} label={dict.breadcrumb} homeLabel={dict.home} dark className="mb-10" />
          <h1 className="type-display text-[clamp(2.2rem,5vw,4rem)]">{dict.searchSite}</h1>
          <form method="get" action={`/${locale}/search`} role="search" className="mt-8 flex max-w-2xl">
            <label htmlFor="site-search" className="sr-only">
              {dict.search}
            </label>
            <input
              id="site-search"
              type="search"
              name="q"
              defaultValue={q}
              maxLength={100}
              placeholder={dict.searchPlaceholder}
              className="min-h-14 min-w-0 flex-1 border border-white/25 bg-white/5 px-5 text-lg text-white placeholder:text-titanium-400 focus:border-blue-400"
            />
            <button type="submit" className="inline-flex min-h-14 items-center gap-2 bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700">
              <SearchIcon size={20} />
              <span className="hidden sm:inline">{dict.search}</span>
              <span className="sr-only sm:hidden">{dict.search}</span>
            </button>
          </form>
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container-site">
          <p role="status" className="text-titanium-600">
            {!hasQuery ? dict.searchNoQuery : total === 0 ? dict.searchNoResults : (
              <>
                {dict.searchResultsFor} <strong className="text-graphite-950">“{q}”</strong> · {dict.resultsCount(total)}
              </>
            )}
          </p>
          {hasQuery && total === 0 ? (
            <Link href={`/${locale}/products`} className="mt-6 inline-flex min-h-11 items-center bg-graphite-950 px-5 font-semibold text-white hover:bg-graphite-800">
              {dict.productCatalog}
            </Link>
          ) : null}

          {results.products.length ? (
            <div className="mt-12">
              <h2 className="type-wide text-2xl text-graphite-950">
                {dict.products} <span className="font-mono text-base text-titanium-600">{results.products.length}</span>
              </h2>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {results.products.map((p) => (
                  <li key={p.id}>
                    <ProductCard product={p} locale={locale} dict={dict} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {results.articles.length ? (
            <div className="mt-16">
              <h2 className="type-wide text-2xl text-graphite-950">
                {dict.news} <span className="font-mono text-base text-titanium-600">{results.articles.length}</span>
              </h2>
              <ul className="mt-6 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {results.articles.map((a) => (
                  <li key={a.id}>
                    <ArticleCard article={a} locale={locale} dict={dict} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {results.projects.length ? (
            <div className="mt-16">
              <h2 className="type-wide text-2xl text-graphite-950">
                {dict.projects} <span className="font-mono text-base text-titanium-600">{results.projects.length}</span>
              </h2>
              <ul className="mt-6 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {results.projects.map((p) => (
                  <li key={p.id}>
                    <ProjectCard project={p} locale={locale} dict={dict} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}
