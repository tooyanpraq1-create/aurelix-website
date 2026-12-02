import 'server-only'
import { cache } from 'react'
import { and, asc, count, desc, eq, ilike, inArray, isNull, ne, or, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  articleCategories,
  articles,
  media,
  navigationItems,
  pages,
  productCategories,
  productDocuments,
  productImages,
  productRelations,
  products,
  productSpecs,
  projectImages,
  projects,
  siteSettings,
} from '@/lib/db/schema'
import { getMediaMap, toMediaRef, type MediaRef } from './media'
import { normalizeContent } from '@/lib/sections'

/* ───────────── settings & navigation ───────────── */

export const getSettings = cache(async () => {
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1)
  if (!row) throw new Error('Site settings are missing. Run "npm run db:seed" to create the initial content.')
  const mediaMap = await getMediaMap([row.logoMediaId, row.defaultOgImageId, row.footerImageId])
  return {
    ...row,
    logo: row.logoMediaId ? (mediaMap.get(row.logoMediaId) ?? null) : null,
    defaultOgImage: row.defaultOgImageId ? (mediaMap.get(row.defaultOgImageId) ?? null) : null,
    footerImage: row.footerImageId ? (mediaMap.get(row.footerImageId) ?? null) : null,
  }
})
export type PublicSettings = Awaited<ReturnType<typeof getSettings>>

export type NavNode = {
  id: number
  labelEn: string
  labelTh: string
  linkType: 'internal' | 'external'
  href: string
  openInNewTab: boolean
  children: NavNode[]
}

export const getNavigation = cache(async (menu: 'header' | 'footer'): Promise<NavNode[]> => {
  const rows = await db
    .select()
    .from(navigationItems)
    .where(and(eq(navigationItems.menu, menu), eq(navigationItems.visible, true)))
    .orderBy(asc(navigationItems.sort), asc(navigationItems.id))
  const toNode = (r: (typeof rows)[number]): NavNode => ({
    id: r.id,
    labelEn: r.labelEn,
    labelTh: r.labelTh,
    linkType: r.linkType,
    href: r.href,
    openInNewTab: r.openInNewTab,
    children: [],
  })
  const roots = rows.filter((r) => r.parentId === null).map(toNode)
  const byId = new Map(roots.map((n) => [n.id, n]))
  for (const r of rows) {
    if (r.parentId !== null) byId.get(r.parentId)?.children.push(toNode(r))
  }
  return roots
})

/* ───────────── pages ───────────── */

export type SnapshotSection = { id: number; type: string; visible: boolean; content: Record<string, unknown> }
export type PageSnapshot = {
  titleEn: string
  titleTh: string
  descriptionEn: string
  descriptionTh: string
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
  ogImageId: number | null
  sections: SnapshotSection[]
}

/** Public pages render the snapshot frozen at publish time — never the editor's working copy. */
export const getPublishedPage = cache(async (key: string) => {
  const [row] = await db
    .select({ snapshot: pages.publishedSnapshot, publishedAt: pages.publishedAt, updatedAt: pages.updatedAt, path: pages.path })
    .from(pages)
    .where(and(eq(pages.key, key), eq(pages.status, 'published')))
    .limit(1)
  if (!row || !row.snapshot) return null
  const snapshot = row.snapshot as PageSnapshot
  return {
    ...snapshot,
    sections: snapshot.sections.filter((s) => s.visible).map((s) => ({ ...s, content: normalizeContent(s.type, s.content) })),
    publishedAt: row.publishedAt,
    path: row.path,
  }
})
export type PublishedPage = NonNullable<Awaited<ReturnType<typeof getPublishedPage>>>

export async function listPublishedPagesForSitemap() {
  return db
    .select({ key: pages.key, path: pages.path, publishedAt: pages.publishedAt, snapshot: pages.publishedSnapshot })
    .from(pages)
    .where(eq(pages.status, 'published'))
}

/* ───────────── catalog ───────────── */

/** A product is public only when it is published AND its category is published (or it has none). */
const productIsPublic = and(
  eq(products.status, 'published'),
  or(isNull(products.categoryId), eq(productCategories.status, 'published')),
) as SQL

const productCardFields = {
  id: products.id,
  sku: products.sku,
  slug: products.slug,
  nameEn: products.nameEn,
  nameTh: products.nameTh,
  summaryEn: products.summaryEn,
  summaryTh: products.summaryTh,
  categoryId: products.categoryId,
  categorySlug: productCategories.slug,
  categoryNameEn: productCategories.nameEn,
  categoryNameTh: productCategories.nameTh,
  updatedAt: products.updatedAt,
  publishedAt: products.publishedAt,
}

export type ProductCard = {
  id: number
  sku: string
  slug: string
  nameEn: string
  nameTh: string
  summaryEn: string
  summaryTh: string
  categorySlug: string | null
  categoryNameEn: string | null
  categoryNameTh: string | null
  image: MediaRef | null
}

async function attachPrimaryImages<T extends { id: number }>(rows: T[]): Promise<Array<T & { image: MediaRef | null }>> {
  if (rows.length === 0) return []
  const imgs = await db
    .select({ productId: productImages.productId, mediaId: productImages.mediaId, sort: productImages.sort })
    .from(productImages)
    .where(inArray(productImages.productId, rows.map((r) => r.id)))
    .orderBy(asc(productImages.sort), asc(productImages.id))
  const firstByProduct = new Map<number, number>()
  for (const i of imgs) if (!firstByProduct.has(i.productId)) firstByProduct.set(i.productId, i.mediaId)
  const mediaMap = await getMediaMap([...firstByProduct.values()])
  return rows.map((r) => ({ ...r, image: mediaMap.get(firstByProduct.get(r.id) ?? -1) ?? null }))
}

export const listPublishedCategories = cache(async () => {
  const rows = await db
    .select({
      id: productCategories.id,
      slug: productCategories.slug,
      nameEn: productCategories.nameEn,
      nameTh: productCategories.nameTh,
      descriptionEn: productCategories.descriptionEn,
      descriptionTh: productCategories.descriptionTh,
      imageMediaId: productCategories.imageMediaId,
      updatedAt: productCategories.updatedAt,
      noindex: productCategories.noindex,
    })
    .from(productCategories)
    .where(eq(productCategories.status, 'published'))
    .orderBy(asc(productCategories.sort), asc(productCategories.id))
  const counts = await db
    .select({ categoryId: products.categoryId, n: count() })
    .from(products)
    .where(eq(products.status, 'published'))
    .groupBy(products.categoryId)
  const countBy = new Map(counts.map((c) => [c.categoryId, c.n]))
  const mediaMap = await getMediaMap(rows.map((r) => r.imageMediaId))
  return rows.map((r) => ({ ...r, productCount: countBy.get(r.id) ?? 0, image: r.imageMediaId ? (mediaMap.get(r.imageMediaId) ?? null) : null }))
})
export type PublicCategory = Awaited<ReturnType<typeof listPublishedCategories>>[number]

export const getPublishedCategory = cache(async (slug: string) => {
  const [row] = await db
    .select()
    .from(productCategories)
    .where(and(eq(productCategories.slug, slug), eq(productCategories.status, 'published')))
    .limit(1)
  if (!row) return null
  const mediaMap = await getMediaMap([row.imageMediaId])
  return { ...row, image: row.imageMediaId ? (mediaMap.get(row.imageMediaId) ?? null) : null }
})

export type ProductSort = 'newest' | 'name-asc' | 'name-desc' | 'sku'
export const PRODUCT_SORTS: ProductSort[] = ['newest', 'name-asc', 'name-desc', 'sku']

function escapeLike(q: string) {
  return q.replace(/[\\%_]/g, (c) => '\\' + c)
}

export async function listPublicProducts(opts: {
  q?: string
  categorySlug?: string
  sort?: ProductSort
  page?: number
  pageSize?: number
  locale: 'en' | 'th'
}) {
  const pageSize = opts.pageSize ?? 9
  const page = Math.max(1, opts.page ?? 1)
  const conds: SQL[] = [productIsPublic]
  if (opts.categorySlug) conds.push(eq(productCategories.slug, opts.categorySlug))
  const q = opts.q?.trim().slice(0, 100)
  if (q) {
    const p = `%${escapeLike(q)}%`
    conds.push(
      or(
        ilike(products.nameEn, p),
        ilike(products.nameTh, p),
        ilike(products.sku, p),
        ilike(products.summaryEn, p),
        ilike(products.summaryTh, p),
      ) as SQL,
    )
  }
  const where = and(...conds)
  const nameCol = opts.locale === 'th' ? sql`coalesce(nullif(${products.nameTh}, ''), ${products.nameEn})` : sql`${products.nameEn}`
  const orderBy =
    opts.sort === 'name-asc'
      ? [asc(nameCol)]
      : opts.sort === 'name-desc'
        ? [desc(nameCol)]
        : opts.sort === 'sku'
          ? [asc(products.sku)]
          : [desc(products.publishedAt), desc(products.id)]

  const [{ total }] = await db
    .select({ total: count() })
    .from(products)
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(where)
  const rows = await db
    .select(productCardFields)
    .from(products)
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(where)
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return { items: await attachPrimaryImages(rows), total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getPublicProductsByIds(ids: number[]): Promise<ProductCard[]> {
  if (ids.length === 0) return []
  const rows = await db
    .select(productCardFields)
    .from(products)
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(and(productIsPublic, inArray(products.id, ids)))
  const withImages = await attachPrimaryImages(rows)
  const order = new Map(ids.map((id, i) => [id, i]))
  return withImages.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
}

export const getPublicProduct = cache(async (slug: string) => {
  const [row] = await db
    .select({ product: products, category: productCategories })
    .from(products)
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(and(eq(products.slug, slug), productIsPublic))
    .limit(1)
  if (!row) return null
  return loadProductDetail(row.product, row.category)
})

/** Shared by the public page and the authenticated preview. */
export async function loadProductDetail(product: typeof products.$inferSelect, category: typeof productCategories.$inferSelect | null, publicRelatedOnly = true) {
  const [images, specs, docs, related] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, product.id)).orderBy(asc(productImages.sort), asc(productImages.id)),
    db.select().from(productSpecs).where(eq(productSpecs.productId, product.id)).orderBy(asc(productSpecs.sort), asc(productSpecs.id)),
    db
      .select({ doc: productDocuments, file: media })
      .from(productDocuments)
      .innerJoin(media, eq(media.id, productDocuments.mediaId))
      .where(eq(productDocuments.productId, product.id))
      .orderBy(asc(productDocuments.sort), asc(productDocuments.id)),
    db.select().from(productRelations).where(eq(productRelations.productId, product.id)).orderBy(asc(productRelations.sort)),
  ])
  const mediaMap = await getMediaMap([...images.map((i) => i.mediaId), product.ogImageId])
  let relatedProducts = await getPublicProductsByIds(related.map((r) => r.relatedProductId))
  if (relatedProducts.length === 0 && product.categoryId && publicRelatedOnly) {
    // Fallback: other published products from the same category.
    const rows = await db
      .select(productCardFields)
      .from(products)
      .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
      .where(and(productIsPublic, eq(products.categoryId, product.categoryId), ne(products.id, product.id)))
      .orderBy(desc(products.publishedAt))
      .limit(3)
    relatedProducts = await attachPrimaryImages(rows)
  }
  return {
    product,
    category,
    images: images.map((i) => mediaMap.get(i.mediaId)).filter((m): m is MediaRef => Boolean(m)),
    ogImage: product.ogImageId ? (mediaMap.get(product.ogImageId) ?? null) : null,
    specs,
    documents: docs.map((d) => ({ ...d.doc, file: toMediaRef(d.file) })),
    related: relatedProducts,
  }
}
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof loadProductDetail>>>

export async function listPublicProductsForSitemap() {
  return db
    .select({ slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
    .where(and(productIsPublic, eq(products.noindex, false)))
}

/* ───────────── news ───────────── */

const articleCardFields = {
  id: articles.id,
  slug: articles.slug,
  titleEn: articles.titleEn,
  titleTh: articles.titleTh,
  excerptEn: articles.excerptEn,
  excerptTh: articles.excerptTh,
  publishedAt: articles.publishedAt,
  featuredImageId: articles.featuredImageId,
  categoryId: articles.categoryId,
  categorySlug: articleCategories.slug,
  categoryNameEn: articleCategories.nameEn,
  categoryNameTh: articleCategories.nameTh,
  updatedAt: articles.updatedAt,
}

async function withArticleImages<T extends { featuredImageId: number | null }>(rows: T[]) {
  const mediaMap = await getMediaMap(rows.map((r) => r.featuredImageId))
  return rows.map((r) => ({ ...r, image: r.featuredImageId ? (mediaMap.get(r.featuredImageId) ?? null) : null }))
}

export async function listPublicArticles(opts: { categorySlug?: string; page?: number; pageSize?: number; excludeId?: number }) {
  const pageSize = opts.pageSize ?? 9
  const page = Math.max(1, opts.page ?? 1)
  const conds: SQL[] = [eq(articles.status, 'published')]
  if (opts.categorySlug) conds.push(eq(articleCategories.slug, opts.categorySlug))
  if (opts.excludeId) conds.push(ne(articles.id, opts.excludeId))
  const where = and(...conds)
  const [{ total }] = await db.select({ total: count() }).from(articles).leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId)).where(where)
  const rows = await db
    .select(articleCardFields)
    .from(articles)
    .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
    .where(where)
    .orderBy(desc(articles.publishedAt), desc(articles.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return { items: await withArticleImages(rows), total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}
export type ArticleCard = Awaited<ReturnType<typeof listPublicArticles>>['items'][number]

export const listArticleCategoriesWithCounts = cache(async () => {
  const [rows, counts] = await Promise.all([
    db
      .select({ id: articleCategories.id, slug: articleCategories.slug, nameEn: articleCategories.nameEn, nameTh: articleCategories.nameTh })
      .from(articleCategories)
      .orderBy(asc(articleCategories.sort), asc(articleCategories.id)),
    db.select({ categoryId: articles.categoryId, n: count() }).from(articles).where(eq(articles.status, 'published')).groupBy(articles.categoryId),
  ])
  const countBy = new Map(counts.map((c) => [c.categoryId, c.n]))
  return rows.map((r) => ({ ...r, count: countBy.get(r.id) ?? 0 }))
})

export const getPublicArticle = cache(async (slug: string) => {
  const [row] = await db
    .select({ article: articles, category: articleCategories })
    .from(articles)
    .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
    .where(and(eq(articles.slug, slug), eq(articles.status, 'published')))
    .limit(1)
  if (!row) return null
  return loadArticleDetail(row.article, row.category)
})

export async function loadArticleDetail(article: typeof articles.$inferSelect, category: typeof articleCategories.$inferSelect | null) {
  const mediaMap = await getMediaMap([article.featuredImageId, article.ogImageId])
  // Related: same category first, then most recent.
  const sameCategory = article.categoryId
    ? await db
        .select(articleCardFields)
        .from(articles)
        .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
        .where(and(eq(articles.status, 'published'), eq(articles.categoryId, article.categoryId), ne(articles.id, article.id)))
        .orderBy(desc(articles.publishedAt))
        .limit(3)
    : []
  let related = sameCategory
  if (related.length < 3) {
    const more = await db
      .select(articleCardFields)
      .from(articles)
      .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
      .where(and(eq(articles.status, 'published'), ne(articles.id, article.id)))
      .orderBy(desc(articles.publishedAt))
      .limit(6)
    const seen = new Set(related.map((r) => r.id))
    related = [...related, ...more.filter((m) => !seen.has(m.id))].slice(0, 3)
  }
  return {
    article,
    category,
    image: article.featuredImageId ? (mediaMap.get(article.featuredImageId) ?? null) : null,
    ogImage: article.ogImageId ? (mediaMap.get(article.ogImageId) ?? null) : null,
    related: await withArticleImages(related),
  }
}
export type ArticleDetail = Awaited<ReturnType<typeof loadArticleDetail>>

export async function listPublicArticlesForSitemap() {
  return db
    .select({ slug: articles.slug, updatedAt: articles.updatedAt })
    .from(articles)
    .where(and(eq(articles.status, 'published'), eq(articles.noindex, false)))
}

/* ───────────── projects ───────────── */

export async function listPublicProjects(ids?: number[], limit?: number) {
  const conds: SQL[] = [eq(projects.status, 'published')]
  if (ids && ids.length) conds.push(inArray(projects.id, ids))
  let q = db
    .select()
    .from(projects)
    .where(and(...conds))
    .orderBy(asc(projects.sort), desc(projects.year), desc(projects.id))
    .$dynamic()
  if (limit) q = q.limit(limit)
  const rows = await q
  const mediaMap = await getMediaMap(rows.map((r) => r.coverImageId))
  let out = rows.map((r) => ({ ...r, cover: r.coverImageId ? (mediaMap.get(r.coverImageId) ?? null) : null }))
  if (ids && ids.length) {
    const order = new Map(ids.map((id, i) => [id, i]))
    out = out.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  }
  return out
}
export type PublicProject = Awaited<ReturnType<typeof listPublicProjects>>[number]

export const getPublicProject = cache(async (slug: string) => {
  const [row] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.slug, slug), eq(projects.status, 'published')))
    .limit(1)
  if (!row) return null
  return loadProjectDetail(row)
})

export async function loadProjectDetail(project: typeof projects.$inferSelect) {
  const gallery = await db.select().from(projectImages).where(eq(projectImages.projectId, project.id)).orderBy(asc(projectImages.sort))
  const mediaMap = await getMediaMap([project.coverImageId, ...gallery.map((g) => g.mediaId)])
  const others = (await listPublicProjects(undefined, 4)).filter((p) => p.id !== project.id).slice(0, 3)
  return {
    project,
    cover: project.coverImageId ? (mediaMap.get(project.coverImageId) ?? null) : null,
    gallery: gallery.map((g) => mediaMap.get(g.mediaId)).filter((m): m is MediaRef => Boolean(m)),
    others,
  }
}
export type ProjectDetail = Awaited<ReturnType<typeof loadProjectDetail>>

export async function listPublicProjectsForSitemap() {
  return db
    .select({ slug: projects.slug, updatedAt: projects.updatedAt })
    .from(projects)
    .where(and(eq(projects.status, 'published'), eq(projects.noindex, false)))
}

/* ───────────── search ───────────── */

export async function searchSite(rawQuery: string, locale: 'en' | 'th') {
  const q = rawQuery.trim().slice(0, 100)
  if (q.length < 2) return { products: [], articles: [], projects: [] }
  const p = `%${escapeLike(q)}%`
  const productResults = await listPublicProducts({ q, locale, pageSize: 12 })
  const articleRows = await db
    .select(articleCardFields)
    .from(articles)
    .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
    .where(
      and(
        eq(articles.status, 'published'),
        or(ilike(articles.titleEn, p), ilike(articles.titleTh, p), ilike(articles.excerptEn, p), ilike(articles.excerptTh, p), ilike(articles.bodyEn, p), ilike(articles.bodyTh, p)),
      ),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(12)
  const projectRows = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.status, 'published'),
        or(ilike(projects.titleEn, p), ilike(projects.titleTh, p), ilike(projects.summaryEn, p), ilike(projects.summaryTh, p), ilike(projects.industryEn, p), ilike(projects.industryTh, p)),
      ),
    )
    .limit(12)
  const mediaMap = await getMediaMap(projectRows.map((r) => r.coverImageId))
  return {
    products: productResults.items,
    articles: await withArticleImages(articleRows),
    projects: projectRows.map((r) => ({ ...r, cover: r.coverImageId ? (mediaMap.get(r.coverImageId) ?? null) : null })),
  }
}
