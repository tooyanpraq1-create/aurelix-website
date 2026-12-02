import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { articles, pages, productCategories, products, projects } from '@/lib/db/schema'
import type { PageSnapshot } from '@/lib/data/public'
import { getSettings } from '@/lib/data/public'
import { SEO_LIMITS, seoDescription, seoTitle, thaiCoverage, visibleLength, type SeoSource } from '@/lib/seo/effective'

export { SEO_LIMITS, visibleLength }

/**
 * Builds the SEO audit shown in the admin. The effective titles and descriptions are computed with
 * exactly the same fallbacks the public pages use in generateMetadata, so what is shown here is what
 * search engines receive.
 */

export type SeoType = 'page' | 'category' | 'product' | 'article' | 'project'
export type SeoIssue = 'no-description' | 'title-long' | 'description-long' | 'description-short' | 'thai-missing'

export const ISSUE_LABELS: Record<SeoIssue, string> = {
  'no-description': 'No description',
  'title-long': 'Title may be cut off',
  'description-long': 'Description may be cut off',
  'description-short': 'Description is short',
  'thai-missing': 'Thai falls back to English',
}

export type SeoRow = {
  key: string
  type: SeoType
  name: string
  status: 'draft' | 'published' | 'unpublished' | 'archived'
  editHref: string
  path: string
  isPublic: boolean
  inSitemap: boolean
  noindex: boolean
  title: { en: string; th: string }
  description: { en: string; th: string }
  customTitle: boolean
  customDescription: boolean
  issues: SeoIssue[]
  note?: string
}

/** Effective EN/TH title and description (shared with the public pages) plus the checks run on them. */
function effective(src: SeoSource, companyEn: string, companyTh: string) {
  const company = { en: companyEn, th: companyTh }
  const title = { en: seoTitle('en', src, company), th: seoTitle('th', src, company) }
  const description = { en: seoDescription('en', src), th: seoDescription('th', src) }
  const thai = thaiCoverage(src)
  const issues: SeoIssue[] = []
  const descLens = [visibleLength(description.en.trim()), visibleLength(description.th.trim())]
  if (!description.en.trim()) issues.push('no-description')
  if (visibleLength(title.en) > SEO_LIMITS.titleMax || visibleLength(title.th) > SEO_LIMITS.titleMax) issues.push('title-long')
  if (descLens.some((n) => n > SEO_LIMITS.descriptionMax)) issues.push('description-long')
  if (description.en.trim() && descLens.some((n) => n > 0 && n < SEO_LIMITS.descriptionMin)) issues.push('description-short')
  if (!thai.title || (!thai.description && description.en.trim())) issues.push('thai-missing')
  return { title, description, issues, customTitle: !!src.seoTitleEn.trim(), customDescription: !!src.seoDescriptionEn.trim() }
}

export async function seoAudit(): Promise<SeoRow[]> {
  const settings = await getSettings()
  const cEn = settings.companyNameEn
  const cTh = settings.companyNameTh
  const [pageRows, categoryRows, productRows, articleRows, projectRows] = await Promise.all([
    db.select().from(pages).orderBy(asc(pages.path)),
    db.select().from(productCategories).orderBy(asc(productCategories.sort), asc(productCategories.nameEn)),
    db
      .select({ p: products, categoryStatus: productCategories.status, categoryName: productCategories.nameEn })
      .from(products)
      .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
      .orderBy(asc(products.nameEn)),
    db.select().from(articles).orderBy(asc(articles.titleEn)),
    db.select().from(projects).orderBy(asc(projects.sort), asc(projects.titleEn)),
  ])
  const rows: SeoRow[] = []

  for (const p of pageRows) {
    const snap = (p.status === 'published' ? (p.publishedSnapshot as PageSnapshot | null) : null) ?? null
    const src = snap ?? p
    const e = effective(
      {
        nameEn: src.titleEn,
        nameTh: src.titleTh,
        seoTitleEn: src.seoTitleEn,
        seoTitleTh: src.seoTitleTh,
        seoDescriptionEn: src.seoDescriptionEn,
        seoDescriptionTh: src.seoDescriptionTh,
        textEn: src.descriptionEn,
        textTh: src.descriptionTh,
      },
      cEn,
      cTh,
    )
    const isPublic = p.status === 'published' && !!p.publishedSnapshot
    rows.push({
      key: `page-${p.id}`,
      type: 'page',
      name: p.titleEn,
      status: p.status,
      editHref: `/admin/pages/${encodeURIComponent(p.key)}`,
      path: p.path,
      isPublic,
      noindex: src.noindex,
      inSitemap: isPublic && !src.noindex,
      ...e,
      note: isPublic && p.hasUnpublishedChanges ? 'Saved changes are not published yet. Shown: the live version.' : undefined,
    })
  }
  for (const c of categoryRows) {
    const e = effective(
      { nameEn: c.nameEn, nameTh: c.nameTh, seoTitleEn: c.seoTitleEn, seoTitleTh: c.seoTitleTh, seoDescriptionEn: c.seoDescriptionEn, seoDescriptionTh: c.seoDescriptionTh, textEn: c.descriptionEn, textTh: c.descriptionTh },
      cEn,
      cTh,
    )
    const isPublic = c.status === 'published'
    rows.push({ key: `category-${c.id}`, type: 'category', name: c.nameEn, status: c.status, editHref: `/admin/categories/${c.id}`, path: `/products/category/${c.slug}`, isPublic, noindex: c.noindex, inSitemap: isPublic && !c.noindex, ...e })
  }
  for (const { p, categoryStatus, categoryName } of productRows) {
    const e = effective(
      {
        nameEn: p.nameEn,
        nameTh: p.nameTh,
        qualifier: p.sku,
        seoTitleEn: p.seoTitleEn,
        seoTitleTh: p.seoTitleTh,
        seoDescriptionEn: p.seoDescriptionEn,
        seoDescriptionTh: p.seoDescriptionTh,
        textEn: p.summaryEn,
        textTh: p.summaryTh,
      },
      cEn,
      cTh,
    )
    const categoryHidden = p.categoryId != null && categoryStatus !== 'published'
    const isPublic = p.status === 'published' && !categoryHidden
    rows.push({
      key: `product-${p.id}`,
      type: 'product',
      name: `${p.nameEn} · ${p.sku}`,
      status: p.status,
      editHref: `/admin/products/${p.id}`,
      path: `/products/${p.slug}`,
      isPublic,
      noindex: p.noindex,
      inSitemap: isPublic && !p.noindex,
      ...e,
      note: p.status === 'published' && categoryHidden ? `Not public: its category “${categoryName ?? ''}” is not published.` : undefined,
    })
  }
  for (const a of articleRows) {
    const e = effective(
      { nameEn: a.titleEn, nameTh: a.titleTh, seoTitleEn: a.seoTitleEn, seoTitleTh: a.seoTitleTh, seoDescriptionEn: a.seoDescriptionEn, seoDescriptionTh: a.seoDescriptionTh, textEn: a.excerptEn, textTh: a.excerptTh },
      cEn,
      cTh,
    )
    const isPublic = a.status === 'published'
    rows.push({ key: `article-${a.id}`, type: 'article', name: a.titleEn, status: a.status, editHref: `/admin/news/${a.id}`, path: `/news/${a.slug}`, isPublic, noindex: a.noindex, inSitemap: isPublic && !a.noindex, ...e })
  }
  for (const p of projectRows) {
    const e = effective(
      { nameEn: p.titleEn, nameTh: p.titleTh, seoTitleEn: p.seoTitleEn, seoTitleTh: p.seoTitleTh, seoDescriptionEn: p.seoDescriptionEn, seoDescriptionTh: p.seoDescriptionTh, textEn: p.summaryEn, textTh: p.summaryTh },
      cEn,
      cTh,
    )
    const isPublic = p.status === 'published'
    rows.push({ key: `project-${p.id}`, type: 'project', name: p.titleEn, status: p.status, editHref: `/admin/projects/${p.id}`, path: `/projects/${p.slug}`, isPublic, noindex: p.noindex, inSitemap: isPublic && !p.noindex, ...e })
  }
  return rows
}
