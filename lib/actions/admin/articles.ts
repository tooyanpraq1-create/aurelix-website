'use server'

import { and, asc, count, eq, ne, sql } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { articleCategories, articles, media } from '@/lib/db/schema'
import { articleCategorySchema, articleSchema, fieldErrors } from '@/lib/validation'
import { fail, INTENTS, intentMessage, revalidatePublic, runAction, statusForIntent, type ActionResult, type Intent } from './shared'

const DAY = 24 * 60 * 60 * 1000

export async function saveArticleAction(id: number | null, input: unknown, intent: Intent): Promise<ActionResult<{ id: number }>> {
  return runAction('content:manage', async (user) => {
    if (!INTENTS.includes(intent)) return fail('Unknown action.')
    const current = id ? (await db.select().from(articles).where(eq(articles.id, id)).limit(1))[0] : null
    if (id && !current) return fail('This article no longer exists.', undefined, 'CONFLICT')
    const status = statusForIntent(intent, current?.status ?? null)
    const parsed = articleSchema.safeParse({ ...(input as object), status })
    if (!parsed.success) {
      return fail(status === 'published' ? 'The article cannot be published yet. Please complete the highlighted fields.' : 'Please correct the highlighted fields.', fieldErrors(parsed.error))
    }
    const v = parsed.data
    const errors: Record<string, string> = {}
    const clash = await db.select({ id: articles.id }).from(articles).where(and(eq(articles.slug, v.slug), id ? ne(articles.id, id) : undefined)).limit(1)
    if (clash.length) errors.slug = 'This URL slug is already used by another article.'
    if (v.categoryId) {
      const [c] = await db.select({ id: articleCategories.id }).from(articleCategories).where(eq(articleCategories.id, v.categoryId)).limit(1)
      if (!c) errors.categoryId = 'This news category no longer exists.'
    }
    for (const [field, mid] of [
      ['featuredImageId', v.featuredImageId],
      ['ogImageId', v.ogImageId],
    ] as const) {
      if (!mid) continue
      const [m] = await db.select({ kind: media.kind }).from(media).where(eq(media.id, mid)).limit(1)
      if (m?.kind !== 'image') errors[field] = 'Choose an image from the media library.'
    }
    if (v.publishedAt && v.publishedAt.getTime() > Date.now() + DAY) {
      errors.publishedAt = 'Scheduled publishing is not supported. Choose today or an earlier date.'
    }
    if (Object.keys(errors).length) return fail('Please correct the highlighted fields.', errors, errors.slug ? 'CONFLICT' : 'INVALID')

    const now = new Date()
    const values = {
      slug: v.slug,
      categoryId: v.categoryId,
      titleEn: v.titleEn,
      titleTh: v.titleTh,
      excerptEn: v.excerptEn,
      excerptTh: v.excerptTh,
      bodyEn: v.bodyEn,
      bodyTh: v.bodyTh,
      featuredImageId: v.featuredImageId,
      ogImageId: v.ogImageId,
      status,
      publishedAt: v.publishedAt ?? (status === 'published' ? now : null),
      seoTitleEn: v.seoTitleEn,
      seoTitleTh: v.seoTitleTh,
      seoDescriptionEn: v.seoDescriptionEn,
      seoDescriptionTh: v.seoDescriptionTh,
      noindex: v.noindex,
      updatedBy: user.id,
      updatedAt: now,
    }
    let savedId = id
    if (id) await db.update(articles).set(values).where(eq(articles.id, id))
    else savedId = (await db.insert(articles).values({ ...values, createdBy: user.id }).returning({ id: articles.id }))[0]!.id
    await logActivity(user.id, !current ? 'created' : intent === 'save' ? 'updated' : status === 'published' ? 'published' : status === 'draft' ? 'moved to draft' : status, 'article', savedId, v.titleEn)
    revalidatePublic()
    return { ok: true, message: !current && intent === 'save' ? 'Article created as a draft.' : intentMessage(intent, `“${v.titleEn}”`), data: { id: savedId! } }
  })
}

export async function deleteArticleAction(id: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [current] = await db.select({ status: articles.status, title: articles.titleEn }).from(articles).where(eq(articles.id, id)).limit(1)
    if (!current) return fail('This article no longer exists.', undefined, 'CONFLICT')
    if (current.status === 'published') return fail('Unpublish or archive the article before deleting it.', undefined, 'CONFLICT')
    await db.delete(articles).where(eq(articles.id, id))
    await logActivity(user.id, 'deleted', 'article', id, current.title)
    revalidatePublic()
    return { ok: true, message: `“${current.title}” was deleted.` }
  })
}

/* ───────────── news categories ───────────── */

export async function saveArticleCategoryAction(id: number | null, input: unknown): Promise<ActionResult<{ id: number }>> {
  return runAction('content:manage', async (user) => {
    const parsed = articleCategorySchema.safeParse(input)
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const v = parsed.data
    const clash = await db.select({ id: articleCategories.id }).from(articleCategories).where(and(eq(articleCategories.slug, v.slug), id ? ne(articleCategories.id, id) : undefined)).limit(1)
    if (clash.length) return fail('This URL slug is already used by another news category.', { slug: 'This URL slug is already used by another news category.' }, 'CONFLICT')
    let savedId = id
    if (id) {
      const updated = await db.update(articleCategories).set({ ...v, updatedAt: new Date() }).where(eq(articleCategories.id, id)).returning({ id: articleCategories.id })
      if (!updated.length) return fail('This news category no longer exists.', undefined, 'CONFLICT')
    } else {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${articleCategories.sort}), 0)::int` }).from(articleCategories)
      savedId = (await db.insert(articleCategories).values({ ...v, sort: max + 10 }).returning({ id: articleCategories.id }))[0]!.id
    }
    await logActivity(user.id, id ? 'updated' : 'created', 'news category', savedId, v.nameEn)
    revalidatePublic()
    return { ok: true, message: id ? `“${v.nameEn}” saved.` : `News category “${v.nameEn}” created.`, data: { id: savedId! } }
  })
}

export async function deleteArticleCategoryAction(id: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [current] = await db.select().from(articleCategories).where(eq(articleCategories.id, id)).limit(1)
    if (!current) return fail('This news category no longer exists.', undefined, 'CONFLICT')
    const [{ n }] = await db.select({ n: count() }).from(articles).where(eq(articles.categoryId, id))
    await db.delete(articleCategories).where(eq(articleCategories.id, id)) // articles keep existing without a category
    await logActivity(user.id, 'deleted', 'news category', id, current.nameEn)
    revalidatePublic()
    return { ok: true, message: `“${current.nameEn}” was deleted.${n ? ` ${n} article${n === 1 ? ' is' : 's are'} now uncategorised.` : ''}` }
  })
}

export async function moveArticleCategoryAction(id: number, delta: number): Promise<ActionResult> {
  return runAction('content:manage', async () => {
    const rows = await db.select({ id: articleCategories.id }).from(articleCategories).orderBy(asc(articleCategories.sort), asc(articleCategories.id))
    const index = rows.findIndex((r) => r.id === id)
    if (index < 0) return fail('This news category no longer exists.', undefined, 'CONFLICT')
    const target = index + (delta < 0 ? -1 : 1)
    if (target < 0 || target >= rows.length) return { ok: true, message: 'Already at the edge of the list.' }
    const order = rows.slice()
    const [item] = order.splice(index, 1)
    order.splice(target, 0, item!)
    await db.transaction(async (tx) => {
      for (let i = 0; i < order.length; i++) await tx.update(articleCategories).set({ sort: (i + 1) * 10 }).where(eq(articleCategories.id, order[i]!.id))
    })
    revalidatePublic()
    return { ok: true, message: 'Order saved.' }
  })
}
