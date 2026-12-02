import type { MetadataRoute } from 'next'
import {
  listPublicArticlesForSitemap,
  listPublicProductsForSitemap,
  listPublicProjectsForSitemap,
  listPublishedCategories,
  listPublishedPagesForSitemap,
  type PageSnapshot,
} from '@/lib/data/public'
import { LOCALES } from '@/lib/i18n/config'
import { absoluteUrl, localePath } from '@/lib/seo'

/** Generated from published, indexable records only. Drafts, previews and admin pages never appear. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, categories, products, articles, projects] = await Promise.all([
    listPublishedPagesForSitemap(),
    listPublishedCategories(),
    listPublicProductsForSitemap(),
    listPublicArticlesForSitemap(),
    listPublicProjectsForSitemap(),
  ])
  const entries: MetadataRoute.Sitemap = []
  const add = (path: string, lastModified?: Date | null) => {
    const languages = Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(localePath(l, path))]))
    for (const l of LOCALES) {
      entries.push({ url: absoluteUrl(localePath(l, path)), lastModified: lastModified ?? undefined, alternates: { languages } })
    }
  }
  for (const p of pages) {
    const snap = p.snapshot as PageSnapshot | null
    if (!snap || snap.noindex) continue
    add(p.path, p.publishedAt)
  }
  for (const c of categories) if (!c.noindex) add(`/products/category/${c.slug}`)
  for (const p of products) add(`/products/${p.slug}`, p.updatedAt)
  for (const a of articles) add(`/news/${a.slug}`, a.updatedAt)
  for (const p of projects) add(`/projects/${p.slug}`, p.updatedAt)
  return entries
}

export const dynamic = 'force-dynamic'
