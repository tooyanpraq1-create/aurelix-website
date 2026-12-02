import 'server-only'
import { asc, count, desc, eq, inArray, notInArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  activityLog,
  articleCategories,
  articles,
  inquiries,
  media,
  pages,
  productCategories,
  productImages,
  products,
  projects,
  users,
} from '@/lib/db/schema'
import type { PickOption } from '@/components/admin/item-picker'
import { mediaUrl } from '@/lib/storage'
import { formatDateTime } from '@/lib/utils'

export async function productOptions(): Promise<PickOption[]> {
  const rows = await db.select({ id: products.id, name: products.nameEn, sku: products.sku, status: products.status }).from(products).orderBy(asc(products.nameEn))
  return rows.map((r) => ({ id: r.id, label: r.name, meta: r.sku, status: r.status }))
}

export async function categoryOptions(): Promise<PickOption[]> {
  const rows = await db
    .select({ id: productCategories.id, name: productCategories.nameEn, status: productCategories.status })
    .from(productCategories)
    .orderBy(asc(productCategories.sort), asc(productCategories.nameEn))
  return rows.map((r) => ({ id: r.id, label: r.name, status: r.status }))
}

export async function projectOptions(): Promise<PickOption[]> {
  const rows = await db.select({ id: projects.id, title: projects.titleEn, industry: projects.industryEn, status: projects.status }).from(projects).orderBy(asc(projects.sort), asc(projects.titleEn))
  return rows.map((r) => ({ id: r.id, label: r.title, meta: r.industry, status: r.status }))
}

export async function articleCategoryOptions() {
  return db.select({ id: articleCategories.id, name: articleCategories.nameEn, slug: articleCategories.slug }).from(articleCategories).orderBy(asc(articleCategories.sort), asc(articleCategories.nameEn))
}

export async function userName(id: number | null | undefined) {
  if (!id) return null
  const [u] = await db.select({ name: users.name }).from(users).where(eq(users.id, id)).limit(1)
  return u?.name ?? null
}

/** "Created", "Last updated" … rows for the publishing panel. */
export async function editorMeta(row: { createdAt: Date; updatedAt: Date; updatedBy?: number | null; publishedAt?: Date | null }) {
  const by = await userName(row.updatedBy ?? null)
  return [
    { label: 'Created', value: formatDateTime(row.createdAt) },
    { label: 'Last updated', value: formatDateTime(row.updatedAt) + (by ? ` · ${by}` : '') },
    ...(row.publishedAt ? [{ label: 'First published', value: formatDateTime(row.publishedAt) }] : []),
  ]
}

/** First image (by sort order) of each product, for list thumbnails. */
export async function productThumbs(productIds: number[]) {
  const map = new Map<number, string>()
  if (productIds.length === 0) return map
  const rows = await db
    .select({ productId: productImages.productId, key: media.storageKey, sort: productImages.sort })
    .from(productImages)
    .innerJoin(media, eq(media.id, productImages.mediaId))
    .where(inArray(productImages.productId, productIds))
    .orderBy(asc(productImages.productId), asc(productImages.sort))
  for (const r of rows) if (!map.has(r.productId)) map.set(r.productId, mediaUrl(r.key))
  return map
}

export async function dashboardData() {
  const statusCounts = async (table: typeof products | typeof articles | typeof projects | typeof productCategories) => {
    const rows = await db.select({ status: table.status, n: count() }).from(table).groupBy(table.status)
    const out = { draft: 0, published: 0, unpublished: 0, archived: 0, total: 0 }
    for (const r of rows) {
      out[r.status] = r.n
      out.total += r.n
    }
    return out
  }
  const [productStats, articleStats, projectStats, categoryStats, inquiryRows, mediaCount, pagesWithChanges, recentActivity, recentInquiries] = await Promise.all([
    statusCounts(products),
    statusCounts(articles),
    statusCounts(projects),
    statusCounts(productCategories),
    db.select({ status: inquiries.status, n: count() }).from(inquiries).groupBy(inquiries.status),
    db.select({ n: count() }).from(media),
    db.select({ key: pages.key, title: pages.titleEn }).from(pages).where(eq(pages.hasUnpublishedChanges, true)).orderBy(asc(pages.titleEn)),
    db
      .select({ id: activityLog.id, action: activityLog.action, entityType: activityLog.entityType, entityId: activityLog.entityId, label: activityLog.entityLabel, at: activityLog.createdAt, user: users.name })
      .from(activityLog)
      .leftJoin(users, eq(users.id, activityLog.userId))
      .where(notInArray(activityLog.action, ['signed in', 'signed out']))
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(10),
    db
      .select({ id: inquiries.id, name: inquiries.name, company: inquiries.company, subject: inquiries.subject, status: inquiries.status, type: inquiries.type, at: inquiries.createdAt, product: inquiries.productReference })
      .from(inquiries)
      .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
      .limit(6),
  ])
  const inquiryStats = { new: 0, read: 0, closed: 0, total: 0 }
  for (const r of inquiryRows) {
    inquiryStats[r.status] = r.n
    inquiryStats.total += r.n
  }
  return {
    productStats,
    articleStats,
    projectStats,
    categoryStats,
    inquiryStats,
    mediaCount: mediaCount[0]?.n ?? 0,
    pagesWithChanges,
    recentActivity,
    recentInquiries,
  }
}

/** Where to edit an entity mentioned in the activity log. */
export function activityHref(entityType: string, entityId: number | null, label: string) {
  if (!entityId && entityType !== 'settings') return null
  switch (entityType) {
    case 'product':
      return `/admin/products/${entityId}`
    case 'category':
      return `/admin/categories/${entityId}`
    case 'article':
      return `/admin/news/${entityId}`
    case 'project':
      return `/admin/projects/${entityId}`
    case 'media':
      return `/admin/media/${entityId}`
    case 'inquiry':
      return `/admin/inquiries/${entityId}`
    case 'page':
      return label ? `/admin/pages/${encodeURIComponent(label.split(' · ')[0] ?? '')}` : null
    case 'navigation':
      return '/admin/navigation'
    case 'settings':
      return '/admin/settings'
    case 'user':
      return `/admin/users/${entityId}`
    default:
      return null
  }
}

