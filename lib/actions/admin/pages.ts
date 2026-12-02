'use server'

import { and, eq, inArray, notInArray } from 'drizzle-orm'
import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media, pages, pageSections } from '@/lib/db/schema'
import { buildPageSnapshot } from '@/lib/data/page-snapshot'
import type { PageSnapshot } from '@/lib/data/public'
import { buildSectionSchema, collectImageIds, getSectionDef } from '@/lib/sections'
import { fieldErrors, pageMetaSchema } from '@/lib/validation'
import { fail, revalidatePublic, runAction, type ActionResult } from './shared'

const PAGE_INTENTS = ['save', 'publish', 'unpublish', 'draft'] as const
type PageIntent = (typeof PAGE_INTENTS)[number]
const MAX_SECTIONS = 30

/** JSON with sorted keys: jsonb does not preserve key order, so plain JSON.stringify comparisons would lie. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value as Record<string, unknown>)
      .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

const sectionEnvelope = z.object({
  id: z.number().int().positive().nullable(),
  type: z.string().max(40),
  visible: z.boolean(),
  content: z.record(z.string(), z.unknown()),
})

/**
 * Saves the editor's working copy of a page. Publishing additionally freezes the working copy into
 * the snapshot that the public website renders, so half-finished edits are never visible to visitors.
 */
export async function savePageAction(key: string, input: unknown, intent: PageIntent): Promise<ActionResult<{ sectionIds: number[] }>> {
  return runAction('content:manage', async (user) => {
    if (!PAGE_INTENTS.includes(intent)) return fail('Unknown action.')
    const [page] = await db.select().from(pages).where(eq(pages.key, key)).limit(1)
    if (!page) return fail('This page no longer exists.', undefined, 'CONFLICT')
    if (key === 'home' && intent !== 'save' && intent !== 'publish') return fail('The homepage cannot be taken offline.', undefined, 'INVALID')

    const raw = (input ?? {}) as { meta?: unknown; sections?: unknown }
    const errors: Record<string, string> = {}
    const meta = pageMetaSchema.safeParse(raw.meta)
    if (!meta.success) Object.assign(errors, fieldErrors(meta.error))

    const list = z.array(sectionEnvelope).max(MAX_SECTIONS, `A page can have at most ${MAX_SECTIONS} sections`).safeParse(raw.sections)
    if (!list.success) return fail('The page sections could not be read. Reload the editor and try again.')
    const sections = list.data
    const existing = await db.select({ id: pageSections.id, type: pageSections.type }).from(pageSections).where(eq(pageSections.pageId, page.id))
    const existingType = new Map(existing.map((s) => [s.id, s.type]))

    const parsedContent: Record<string, unknown>[] = []
    const imageIds = new Set<number>()
    sections.forEach((s, i) => {
      if (!getSectionDef(s.type)) {
        errors[`sections.${i}`] = 'Unknown section type.'
        parsedContent.push({})
        return
      }
      if (s.id && existingType.has(s.id) && existingType.get(s.id) !== s.type) errors[`sections.${i}`] = 'The section type cannot be changed.'
      const r = buildSectionSchema(s.type).safeParse(s.content)
      if (!r.success) {
        for (const [path, message] of Object.entries(fieldErrors(r.error))) errors[`sections.${i}.${path}`] = message
        parsedContent.push({})
      } else {
        parsedContent.push(r.data as Record<string, unknown>)
        for (const id of collectImageIds(s.type, r.data as Record<string, unknown>)) imageIds.add(id)
      }
    })
    if (meta.success && meta.data.ogImageId) imageIds.add(meta.data.ogImageId)
    if (imageIds.size) {
      const found = await db.select({ id: media.id, kind: media.kind }).from(media).where(inArray(media.id, [...imageIds]))
      const ok = new Set(found.filter((m) => m.kind === 'image').map((m) => m.id))
      sections.forEach((s, i) => {
        if (collectImageIds(s.type, parsedContent[i] ?? {}).some((id) => !ok.has(id))) errors[`sections.${i}`] = 'An image in this section no longer exists in the media library.'
      })
      if (meta.success && meta.data.ogImageId && !ok.has(meta.data.ogImageId)) errors.ogImageId = 'Choose an image from the media library.'
    }
    if (Object.keys(errors).length || !meta.success) {
      return fail(intent === 'publish' ? 'The page cannot be published yet. Please complete the highlighted fields.' : 'Please correct the highlighted fields.', errors)
    }

    const now = new Date()
    const result = await db.transaction(async (tx) => {
      await tx
        .update(pages)
        .set({ ...meta.data, updatedBy: user.id, updatedAt: now })
        .where(eq(pages.id, page.id))
      const keep = sections.map((s) => s.id).filter((id): id is number => !!id && existingType.has(id))
      await tx.delete(pageSections).where(keep.length ? and(eq(pageSections.pageId, page.id), notInArray(pageSections.id, keep)) : eq(pageSections.pageId, page.id))
      const ids: number[] = []
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i]!
        const content = parsedContent[i]!
        if (s.id && existingType.has(s.id)) {
          await tx.update(pageSections).set({ sort: i, visible: s.visible, content, updatedAt: now }).where(eq(pageSections.id, s.id))
          ids.push(s.id)
        } else {
          const [row] = await tx.insert(pageSections).values({ pageId: page.id, type: s.type, sort: i, visible: s.visible, content }).returning({ id: pageSections.id })
          ids.push(row!.id)
        }
      }
      const snapshot = await buildPageSnapshot(page.id, tx)
      if (intent === 'publish') {
        await tx.update(pages).set({ status: 'published', publishedSnapshot: snapshot, publishedAt: now, hasUnpublishedChanges: false }).where(eq(pages.id, page.id))
      } else {
        const differs = stable(snapshot) !== stable(page.publishedSnapshot as PageSnapshot | null)
        const status = intent === 'unpublish' ? 'unpublished' : intent === 'draft' ? 'draft' : page.status
        await tx.update(pages).set({ status, hasUnpublishedChanges: status === 'published' ? differs : false }).where(eq(pages.id, page.id))
      }
      return ids
    })

    const label = `${page.key} · ${meta.data.titleEn}`
    const verb = intent === 'publish' ? 'published' : intent === 'unpublish' ? 'unpublished' : intent === 'draft' ? 'moved to draft' : 'saved changes to'
    await logActivity(user.id, verb, 'page', page.id, label)
    if (intent !== 'save') revalidatePublic()

    const message =
      intent === 'publish'
        ? `“${meta.data.titleEn}” is published. The website now shows this version.`
        : intent === 'unpublish'
          ? `“${meta.data.titleEn}” is offline. Visitors now get a “not found” page.`
          : intent === 'draft'
            ? `“${meta.data.titleEn}” was moved to draft.`
            : page.status === 'published'
              ? 'Changes saved. They are not live yet — use Preview to check them, then Publish.'
              : 'Changes saved.'
    return { ok: true, message, data: { sectionIds: result } }
  })
}

/** Throws away saved-but-unpublished changes by restoring the working copy from the published snapshot. */
export async function discardPageChangesAction(key: string): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [page] = await db.select().from(pages).where(eq(pages.key, key)).limit(1)
    if (!page) return fail('This page no longer exists.', undefined, 'CONFLICT')
    const snap = page.publishedSnapshot as PageSnapshot | null
    if (!snap) return fail('This page has never been published, so there is no published version to go back to.', undefined, 'CONFLICT')
    await db.transaction(async (tx) => {
      await tx
        .update(pages)
        .set({
          titleEn: snap.titleEn,
          titleTh: snap.titleTh,
          descriptionEn: snap.descriptionEn,
          descriptionTh: snap.descriptionTh,
          seoTitleEn: snap.seoTitleEn,
          seoTitleTh: snap.seoTitleTh,
          seoDescriptionEn: snap.seoDescriptionEn,
          seoDescriptionTh: snap.seoDescriptionTh,
          noindex: snap.noindex,
          ogImageId: snap.ogImageId,
          hasUnpublishedChanges: false,
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .where(eq(pages.id, page.id))
      await tx.delete(pageSections).where(eq(pageSections.pageId, page.id))
      if (snap.sections.length) {
        await tx.insert(pageSections).values(snap.sections.map((s, i) => ({ pageId: page.id, type: s.type, sort: i, visible: s.visible, content: s.content })))
      }
    })
    await logActivity(user.id, 'discarded unpublished changes to', 'page', page.id, `${page.key} · ${snap.titleEn}`)
    return { ok: true, message: 'Unpublished changes were discarded. The editor now matches the live page.' }
  })
}
