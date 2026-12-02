import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Catalog, parseSort } from '@/components/site/catalog'
import { pageTitle, resolveLocale } from '@/components/site/content-page'
import { pageParam, param } from '@/components/site/pagination'
import { loadSectionMedia, PageSections, sectionsExcept } from '@/components/site/sections'
import { getPublishedCategory, getPublishedPage, getSettings, listPublishedCategories } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { buildMetadata, localePath, paginatedMetadata } from '@/lib/seo'
import { seoDescription, seoTitle } from '@/lib/seo/effective'
import { pick } from '@/lib/utils'

// Reads searchParams (search, filters, paging), so it must render per request: the [locale] layout
// otherwise renders pages once and caches them, and that cached render cannot see the query string.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params, searchParams }: PageProps<'/[locale]/products/category/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const [category, settings] = await Promise.all([getPublishedCategory(slug), getSettings()])
  if (!category) notFound()
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const src = { nameEn: category.nameEn, nameTh: category.nameTh, seoTitleEn: category.seoTitleEn, seoTitleTh: category.seoTitleTh, seoDescriptionEn: category.seoDescriptionEn, seoDescriptionTh: category.seoDescriptionTh, textEn: category.descriptionEn, textTh: category.descriptionTh }
  const sp = await searchParams
  const meta = buildMetadata({
    locale,
    path: `/products/category/${category.slug}`,
    title: seoTitle(locale, src, { en: settings.companyNameEn, th: settings.companyNameTh }),
    description: seoDescription(locale, src),
    companyName: company,
    image: category.image ?? settings.defaultOgImage,
    noindex: category.noindex || Boolean(param(sp.q)),
  })
  return param(sp.q) ? meta : paginatedMetadata(meta, pageParam(sp.page), getDictionary(locale).page)
}

export default async function CategoryPage({ params, searchParams }: PageProps<'/[locale]/products/category/[slug]'>) {
  const locale = await resolveLocale(params)
  const { slug } = await params
  const sp = await searchParams
  const [category, categories, productsPage] = await Promise.all([getPublishedCategory(slug), listPublishedCategories(), getPublishedPage('products')])
  if (!category) notFound()
  const dict = getDictionary(locale)
  const active = categories.find((c) => c.id === category.id)
  if (!active) notFound()
  const productsTitle = productsPage ? pageTitle(productsPage, locale) : dict.products
  // The category header reuses the controlled "page header" section design.
  const header = {
    id: -1,
    type: 'pageHeader',
    visible: true,
    content: {
      eyebrow: { en: productsPage?.titleEn ?? 'Products', th: productsPage?.titleTh ?? '' },
      heading: { en: category.nameEn, th: category.nameTh },
      intro: { en: category.descriptionEn, th: category.descriptionTh },
      image: category.imageMediaId,
    },
  }
  const rest = productsPage ? sectionsExcept(productsPage.sections, ['pageHeader']) : []
  const media = await loadSectionMedia([header, ...rest])
  const sourcePath = localePath(locale, `/products/category/${category.slug}`)
  return (
    <>
      <PageSections
        sections={[header]}
        locale={locale}
        media={media}
        sourcePath={sourcePath}
        breadcrumbs={[{ label: productsTitle, path: '/products' }, { label: pick(locale, category.nameEn, category.nameTh) }]}
      />
      <Catalog locale={locale} dict={dict} categories={categories} activeCategory={active} q={param(sp.q)} sort={parseSort(param(sp.sort))} page={pageParam(sp.page)} />
      <PageSections sections={rest} locale={locale} media={media} sourcePath={sourcePath} />
    </>
  )
}
