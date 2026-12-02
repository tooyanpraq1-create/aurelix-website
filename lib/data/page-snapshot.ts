import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pages, pageSections } from '@/lib/db/schema'
import { normalizeContent } from '@/lib/sections'
import type { PageSnapshot } from './public'

type Executor = Pick<typeof db, 'select'>

/**
 * Freezes the editor's working copy of a page (meta + ordered sections) into the
 * snapshot that the public site renders. Used by "Publish" in the admin and by the seed.
 */
export async function buildPageSnapshot(pageId: number, exec: Executor = db): Promise<PageSnapshot> {
  const [page] = await exec.select().from(pages).where(eq(pages.id, pageId)).limit(1)
  if (!page) throw new Error(`Page ${pageId} not found`)
  const rows = await exec
    .select()
    .from(pageSections)
    .where(eq(pageSections.pageId, pageId))
    .orderBy(asc(pageSections.sort), asc(pageSections.id))
  return {
    titleEn: page.titleEn,
    titleTh: page.titleTh,
    descriptionEn: page.descriptionEn,
    descriptionTh: page.descriptionTh,
    seoTitleEn: page.seoTitleEn,
    seoTitleTh: page.seoTitleTh,
    seoDescriptionEn: page.seoDescriptionEn,
    seoDescriptionTh: page.seoDescriptionTh,
    noindex: page.noindex,
    ogImageId: page.ogImageId,
    sections: rows.map((r) => ({ id: r.id, type: r.type, visible: r.visible, content: normalizeContent(r.type, r.content) })),
  }
}
