'use server'

import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media, projectImages, projects } from '@/lib/db/schema'
import { fieldErrors, projectSchema } from '@/lib/validation'
import { fail, INTENTS, intentMessage, revalidatePublic, runAction, statusForIntent, type ActionResult, type Intent } from './shared'

export async function saveProjectAction(id: number | null, input: unknown, intent: Intent): Promise<ActionResult<{ id: number }>> {
  return runAction('content:manage', async (user) => {
    if (!INTENTS.includes(intent)) return fail('Unknown action.')
    const current = id ? (await db.select().from(projects).where(eq(projects.id, id)).limit(1))[0] : null
    if (id && !current) return fail('This project no longer exists.', undefined, 'CONFLICT')
    const status = statusForIntent(intent, current?.status ?? null)
    const parsed = projectSchema.safeParse({ ...(input as object), status })
    if (!parsed.success) {
      return fail(status === 'published' ? 'The project cannot be published yet. Please complete the highlighted fields.' : 'Please correct the highlighted fields.', fieldErrors(parsed.error))
    }
    const v = parsed.data
    const errors: Record<string, string> = {}
    const clash = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.slug, v.slug), id ? ne(projects.id, id) : undefined)).limit(1)
    if (clash.length) errors.slug = 'This URL slug is already used by another project.'
    const galleryIds = [...new Set(v.galleryIds)]
    const ids = [...new Set([...galleryIds, ...(v.coverImageId ? [v.coverImageId] : [])])]
    const rows = ids.length ? await db.select({ id: media.id, kind: media.kind }).from(media).where(inArray(media.id, ids)) : []
    const kind = new Map(rows.map((r) => [r.id, r.kind]))
    if (v.coverImageId && kind.get(v.coverImageId) !== 'image') errors.coverImageId = 'Choose an image from the media library.'
    if (galleryIds.some((g) => kind.get(g) !== 'image')) errors.galleryIds = 'One of the gallery images no longer exists.'
    if (Object.keys(errors).length) return fail('Please correct the highlighted fields.', errors, errors.slug ? 'CONFLICT' : 'INVALID')

    const { galleryIds: _ignored, ...fields } = v
    const values = { ...fields, status, updatedBy: user.id, updatedAt: new Date() }
    const savedId = await db.transaction(async (tx) => {
      let pid = id
      if (pid) await tx.update(projects).set(values).where(eq(projects.id, pid))
      else {
        const [{ max }] = await tx.select({ max: sql<number>`coalesce(max(${projects.sort}), 0)::int` }).from(projects)
        pid = (await tx.insert(projects).values({ ...values, sort: max + 10 }).returning({ id: projects.id }))[0]!.id
      }
      await tx.delete(projectImages).where(eq(projectImages.projectId, pid))
      if (galleryIds.length) await tx.insert(projectImages).values(galleryIds.map((mediaId, sort) => ({ projectId: pid!, mediaId, sort })))
      return pid
    })
    await logActivity(user.id, !current ? 'created' : intent === 'save' ? 'updated' : status === 'published' ? 'published' : status === 'draft' ? 'moved to draft' : status, 'project', savedId, v.titleEn)
    revalidatePublic()
    return { ok: true, message: !current && intent === 'save' ? 'Project created as a draft.' : intentMessage(intent, `“${v.titleEn}”`), data: { id: savedId } }
  })
}

export async function deleteProjectAction(id: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [current] = await db.select({ status: projects.status, title: projects.titleEn }).from(projects).where(eq(projects.id, id)).limit(1)
    if (!current) return fail('This project no longer exists.', undefined, 'CONFLICT')
    if (current.status === 'published') return fail('Unpublish or archive the project before deleting it.', undefined, 'CONFLICT')
    await db.delete(projects).where(eq(projects.id, id))
    await logActivity(user.id, 'deleted', 'project', id, current.title)
    revalidatePublic()
    return { ok: true, message: `“${current.title}” was deleted.` }
  })
}

export async function moveProjectAction(id: number, delta: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const rows = await db.select({ id: projects.id, title: projects.titleEn }).from(projects).orderBy(asc(projects.sort), asc(projects.id))
    const index = rows.findIndex((r) => r.id === id)
    if (index < 0) return fail('This project no longer exists.', undefined, 'CONFLICT')
    const target = index + (delta < 0 ? -1 : 1)
    if (target < 0 || target >= rows.length) return { ok: true, message: 'Already at the edge of the list.' }
    const order = rows.slice()
    const [item] = order.splice(index, 1)
    order.splice(target, 0, item!)
    await db.transaction(async (tx) => {
      for (let i = 0; i < order.length; i++) await tx.update(projects).set({ sort: (i + 1) * 10 }).where(eq(projects.id, order[i]!.id))
    })
    await logActivity(user.id, 'reordered', 'project', id, item!.title)
    revalidatePublic()
    return { ok: true, message: 'Order saved.' }
  })
}
