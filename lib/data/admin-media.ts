import 'server-only'
import { inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  articles,
  media,
  pageSections,
  pages,
  productCategories,
  productDocuments,
  productImages,
  products,
  projectImages,
  projects,
  siteSettings,
} from '@/lib/db/schema'
import type { MediaInfo } from '@/components/admin/editor-kit'
import { collectImageIds } from '@/lib/sections'
import { mediaUrl } from '@/lib/storage'
import type { PageSnapshot } from './public'

export function toMediaInfo(row: typeof media.$inferSelect): MediaInfo {
  return {
    id: row.id,
    kind: row.kind,
    url: mediaUrl(row.storageKey),
    fileName: row.fileName,
    title: row.title,
    altEn: row.altEn,
    altTh: row.altTh,
    width: row.width,
    height: row.height,
    sizeBytes: row.sizeBytes,
    mimeType: row.mimeType,
  }
}

export async function getMediaInfos(ids: Array<number | null | undefined>): Promise<MediaInfo[]> {
  const unique = [...new Set(ids.filter((v): v is number => typeof v === 'number' && v > 0))]
  if (unique.length === 0) return []
  const rows = await db.select().from(media).where(inArray(media.id, unique))
  return rows.map(toMediaInfo)
}

export type MediaUsage = { type: string; label: string; href: string; detail: string }

/**
 * Finds every place a media file is used: product images & documents, category images, article and
 * project images, Open Graph images, site settings and page sections (working copy and published
 * snapshot), plus Markdown bodies that link to the file. Used for the "Where used" list and to block
 * deleting files that are still in use.
 */
export async function getMediaUsageMap(): Promise<Map<number, MediaUsage[]>> {
  const map = new Map<number, MediaUsage[]>()
  const add = (id: number | null | undefined, usage: MediaUsage) => {
    if (!id) return
    const list = map.get(id) ?? []
    if (!list.some((u) => u.href === usage.href && u.detail === usage.detail)) list.push(usage)
    map.set(id, list)
  }

  const [prodRows, imgRows, docRows, catRows, artRows, projRows, projImgRows, pageRows, sectionRows, settingsRows, mediaRows] = await Promise.all([
    db
      .select({ id: products.id, name: products.nameEn, sku: products.sku, og: products.ogImageId, dEn: products.descriptionEn, dTh: products.descriptionTh })
      .from(products),
    db.select({ productId: productImages.productId, mediaId: productImages.mediaId }).from(productImages),
    db.select({ productId: productDocuments.productId, mediaId: productDocuments.mediaId }).from(productDocuments),
    db.select({ id: productCategories.id, name: productCategories.nameEn, image: productCategories.imageMediaId }).from(productCategories),
    db
      .select({ id: articles.id, title: articles.titleEn, featured: articles.featuredImageId, og: articles.ogImageId, bEn: articles.bodyEn, bTh: articles.bodyTh })
      .from(articles),
    db.select({ id: projects.id, title: projects.titleEn, cover: projects.coverImageId }).from(projects),
    db.select({ projectId: projectImages.projectId, mediaId: projectImages.mediaId }).from(projectImages),
    db.select({ id: pages.id, key: pages.key, title: pages.titleEn, og: pages.ogImageId, snapshot: pages.publishedSnapshot }).from(pages),
    db.select({ pageId: pageSections.pageId, type: pageSections.type, content: pageSections.content }).from(pageSections),
    db.select().from(siteSettings),
    db.select({ id: media.id, key: media.storageKey }).from(media),
  ])

  const productById = new Map(prodRows.map((p) => [p.id, p]))
  for (const p of prodRows) add(p.og, { type: 'Product', label: p.name, href: `/admin/products/${p.id}`, detail: 'Social sharing image' })
  for (const r of imgRows) {
    const p = productById.get(r.productId)
    if (p) add(r.mediaId, { type: 'Product', label: p.name, href: `/admin/products/${p.id}`, detail: 'Product image' })
  }
  for (const r of docRows) {
    const p = productById.get(r.productId)
    if (p) add(r.mediaId, { type: 'Product', label: p.name, href: `/admin/products/${p.id}`, detail: 'Downloadable document' })
  }
  for (const c of catRows) add(c.image, { type: 'Category', label: c.name, href: `/admin/categories/${c.id}`, detail: 'Category image' })
  for (const a of artRows) {
    add(a.featured, { type: 'News', label: a.title, href: `/admin/news/${a.id}`, detail: 'Featured image' })
    add(a.og, { type: 'News', label: a.title, href: `/admin/news/${a.id}`, detail: 'Social sharing image' })
  }
  const projectById = new Map(projRows.map((p) => [p.id, p]))
  for (const p of projRows) add(p.cover, { type: 'Project', label: p.title, href: `/admin/projects/${p.id}`, detail: 'Cover image' })
  for (const r of projImgRows) {
    const p = projectById.get(r.projectId)
    if (p) add(r.mediaId, { type: 'Project', label: p.title, href: `/admin/projects/${p.id}`, detail: 'Gallery image' })
  }
  const pageById = new Map(pageRows.map((p) => [p.id, p]))
  for (const p of pageRows) {
    add(p.og, { type: 'Page', label: p.title, href: `/admin/pages/${p.key}`, detail: 'Social sharing image' })
    const snap = p.snapshot as PageSnapshot | null
    if (snap) {
      add(snap.ogImageId, { type: 'Page', label: p.title, href: `/admin/pages/${p.key}`, detail: 'Published version' })
      for (const s of snap.sections ?? []) {
        for (const id of collectImageIds(s.type, s.content)) add(id, { type: 'Page', label: p.title, href: `/admin/pages/${p.key}`, detail: 'Published version' })
      }
    }
  }
  for (const s of sectionRows) {
    const p = pageById.get(s.pageId)
    if (!p) continue
    for (const id of collectImageIds(s.type, (s.content ?? {}) as Record<string, unknown>)) {
      add(id, { type: 'Page', label: p.title, href: `/admin/pages/${p.key}`, detail: 'Page section' })
    }
  }
  const settings = settingsRows[0]
  if (settings) {
    add(settings.logoMediaId, { type: 'Settings', label: 'Site settings', href: '/admin/settings', detail: 'Logo' })
    add(settings.defaultOgImageId, { type: 'Settings', label: 'Site settings', href: '/admin/settings', detail: 'Default sharing image' })
    add(settings.footerImageId, { type: 'Settings', label: 'Site settings', href: '/admin/settings', detail: 'Footer image' })
  }

  // Markdown bodies that embed or link a file by its URL.
  const sectionText = sectionRows.map((s) => ({ pageId: s.pageId, text: JSON.stringify(s.content) }))
  for (const m of mediaRows) {
    for (const p of prodRows) {
      if (p.dEn.includes(m.key) || p.dTh.includes(m.key)) add(m.id, { type: 'Product', label: p.name, href: `/admin/products/${p.id}`, detail: 'Linked in description' })
    }
    for (const a of artRows) {
      if (a.bEn.includes(m.key) || a.bTh.includes(m.key)) add(m.id, { type: 'News', label: a.title, href: `/admin/news/${a.id}`, detail: 'Linked in article text' })
    }
    for (const s of sectionText) {
      const p = pageById.get(s.pageId)
      if (p && s.text.includes(m.key)) add(m.id, { type: 'Page', label: p.title, href: `/admin/pages/${p.key}`, detail: 'Linked in page text' })
    }
  }
  return map
}
