import Link from 'next/link'
import { notFound } from 'next/navigation'
import { listPublicProducts, PRODUCT_SORTS, type ProductSort, type PublicCategory } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { cx, pick } from '@/lib/utils'
import { SearchIcon } from '@/components/icons'
import { ProductCard } from './cards'
import { buildHref, Pagination } from './pagination'

export function parseSort(value: string): ProductSort {
  return (PRODUCT_SORTS as string[]).includes(value) ? (value as ProductSort) : 'newest'
}

/**
 * Product catalog: category navigation, keyword search, sorting and pagination.
 * Works entirely with links and GET forms, so it needs no client-side JavaScript.
 */
export async function Catalog({
  locale,
  dict,
  categories,
  activeCategory,
  q,
  sort,
  page,
}: {
  locale: Locale
  dict: Dictionary
  categories: PublicCategory[]
  activeCategory?: PublicCategory
  q: string
  sort: ProductSort
  page: number
}) {
  const result = await listPublicProducts({ q, sort, page, pageSize: 9, locale, categorySlug: activeCategory?.slug })
  if (page > result.pageCount) notFound()
  const basePath = activeCategory ? `/${locale}/products/category/${activeCategory.slug}` : `/${locale}/products`
  const keep = { q, sort: sort === 'newest' ? undefined : sort }
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1
  const to = Math.min(result.total, result.page * result.pageSize)
  const totalAll = categories.reduce((n, c) => n + c.productCount, 0)
  const sortLabels: Record<ProductSort, string> = {
    newest: dict.sortNewest,
    'name-asc': dict.sortNameAsc,
    'name-desc': dict.sortNameDesc,
    sku: dict.sortSku,
  }

  return (
    <section aria-labelledby="catalog-heading" className="bg-titanium-50 pb-20 pt-10 md:pb-28 md:pt-14">
      <div className="container-site">
        <h2 id="catalog-heading" className="sr-only">
          {dict.productCatalog}
        </h2>

        <nav aria-label={dict.filterByCategory} className="scrollbar-none relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex min-w-max border-b border-titanium-200">
            {[{ slug: '', name: dict.allProducts, count: totalAll, href: buildHref(`/${locale}/products`, keep) }, ...categories.map((c) => ({ slug: c.slug, name: pick(locale, c.nameEn, c.nameTh), count: c.productCount, href: buildHref(`/${locale}/products/category/${c.slug}`, keep) }))].map((c) => {
              const current = (activeCategory?.slug ?? '') === c.slug
              return (
                <li key={c.slug || 'all'}>
                  <Link
                    href={c.href}
                    aria-current={current ? 'page' : undefined}
                    className={cx(
                      '-mb-px flex min-h-12 items-center gap-2 border-b-2 px-4 text-[0.95rem] font-medium transition-colors',
                      current ? 'border-blue-600 text-graphite-950' : 'border-transparent text-titanium-600 hover:text-graphite-950',
                    )}
                  >
                    {c.name}
                    <span className="font-mono text-xs text-titanium-600">{c.count}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <form method="get" action={basePath} role="search" aria-label={dict.searchSite} className="mt-8 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="relative">
            <label htmlFor="catalog-q" className="sr-only">
              {dict.search}
            </label>
            <SearchIcon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-titanium-500" />
            <input
              id="catalog-q"
              type="search"
              name="q"
              defaultValue={q}
              maxLength={100}
              placeholder={dict.searchPlaceholder.split(',')[0]}
              className="min-h-12 w-full border border-titanium-300 bg-white pl-11 pr-4 text-base text-graphite-950 placeholder:text-titanium-600 focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="whitespace-nowrap text-sm text-titanium-600">
              {dict.sortBy}
            </label>
            <select
              id="catalog-sort"
              name="sort"
              defaultValue={sort}
              className="select-field min-h-12 w-full border border-titanium-300 bg-white px-3 pr-10 text-[0.95rem] text-graphite-950 focus:border-blue-600 md:w-auto"
            >
              {PRODUCT_SORTS.map((s) => (
                <option key={s} value={s}>
                  {sortLabels[s]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="min-h-12 bg-graphite-950 px-6 font-semibold text-white transition-colors hover:bg-graphite-800">
            {dict.apply}
          </button>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-titanium-600">
            {result.total > 0 ? dict.showingProducts(from, to, result.total) : dict.noProducts}
          </p>
          {q || sort !== 'newest' ? (
            <Link href={basePath} className="text-sm font-semibold text-blue-700 underline-offset-4 hover:underline">
              {dict.clearFilters}
            </Link>
          ) : null}
        </div>

        {result.items.length ? (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} locale={locale} dict={dict} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 border border-dashed border-titanium-300 bg-white px-6 py-16 text-center">
            <p className="text-lg font-semibold text-graphite-950">{dict.noProducts}</p>
            <p className="mt-2 text-titanium-600">{dict.noProductsHint}</p>
            <Link href={`/${locale}/products`} className="mt-6 inline-flex min-h-11 items-center bg-graphite-950 px-5 font-semibold text-white hover:bg-graphite-800">
              {dict.allProducts}
            </Link>
          </div>
        )}

        <Pagination page={result.page} pageCount={result.pageCount} path={basePath} params={keep} dict={dict} />
      </div>
    </section>
  )
}
