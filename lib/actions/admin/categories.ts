'use server'

import { and, asc, count, eq, ne, sql } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media, productCategories, products } from '@/lib/db/schema'
import { categorySchema, fieldErrors } from '@/lib/validation'
import { fail, INTENTS, intentMessage, revalidatePublic, runAction, statusForIntent, type ActionResult, type Intent } from './shared'

export async function saveCategoryAction(id: number | null, input: unknown, intent: Intent): Promise<ActionResult<{ id: number }>> {
  return runAction('content:manage', async (user) => {
    if (!INTENTS.includes(intent)) return fail('Unknown action.')
    const current = id ? (await db.select().from(productCategories).where(eq(productCategories.id, id)).limit(1))[0] : null
    if (id && !current) return fail('This category no longer exists.', undefined, 'CONFLICT')
    const status = statusForIntent(intent, current?.status ?? null)
    const parsed = categorySchema.safeParse({ ...(input as object), status })
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const v = parsed.data

    const errors: Record<string, string> = {}
    const clash = await db
      .select({ id: productCategories.id })
      .from(productCategories)
      .where(and(eq(productCategories.slug, v.slug), id ? ne(productCategories.id, id) : undefined))
      .limit(1)
    if (clash.length) errors.slug = 'This URL slug is already used by another category.'
    if (v.imageMediaId) {
      const [m] = await db.select({ kind: media.kind }).from(media).where(eq(media.id, v.imageMediaId)).limit(1)
      if (m?.kind !== 'image') errors.imageMediaId = 'Choose an image from the media library.'
    }
    if (Object.keys(errors).length) return fail('Please correct the highlighted fields.', errors, errors.slug ? 'CONFLICT' : 'INVALID')

    let savedId = id
    if (id) {
      await db.update(productCategories).set({ ...v, updatedAt: new Date() }).where(eq(productCategories.id, id))
    } else {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${productCategories.sort}), 0)::int` }).from(productCategories)
      const [row] = await db.insert(productCategories).values({ ...v, sort: max + 10 }).returning({ id: productCategories.id })
      savedId = row!.id
    }
    await logActivity(user.id, !current ? 'created' : intent === 'save' ? 'updated' : status === 'published' ? 'published' : status === 'draft' ? 'moved to draft' : status, 'category', savedId, v.nameEn)
    revalidatePublic()
    let message = !current && intent === 'save' ? 'Category created as a draft.' : intentMessage(intent, `“${v.nameEn}”`)
    if (current && current.status === 'published' && status !== 'published') {
      const [{ n }] = await db.select({ n: count() }).from(products).where(and(eq(products.categoryId, current.id), eq(products.status, 'published')))
      if (n > 0) message += ` Its ${n} published product${n === 1 ? ' is' : 's are'} now hidden from the website too.`
    }
    return { ok: true, message, data: { id: savedId! } }
  })
}

export async function deleteCategoryAction(id: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [current] = await db.select().from(productCategories).where(eq(productCategories.id, id)).limit(1)
    if (!current) return fail('This category no longer exists.', undefined, 'CONFLICT')
    const [{ n }] = await db.select({ n: count() }).from(products).where(eq(products.categoryId, id))
    if (n > 0) return fail(`This category still contains ${n} product${n === 1 ? '' : 's'}. Move them to another category first.`, undefined, 'CONFLICT')
    await db.delete(productCategories).where(eq(productCategories.id, id))
    await logActivity(user.id, 'deleted', 'category', id, current.nameEn)
    revalidatePublic()
    return { ok: true, message: `“${current.nameEn}” was deleted.` }
  })
}

export async function moveCategoryAction(id: number, delta: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const rows = await db.select({ id: productCategories.id, name: productCategories.nameEn }).from(productCategories).orderBy(asc(productCategories.sort), asc(productCategories.id))
    const index = rows.findIndex((r) => r.id === id)
    const target = index + (delta < 0 ? -1 : 1)
    if (index < 0) return fail('This category no longer exists.', undefined, 'CONFLICT')
    if (target < 0 || target >= rows.length) return { ok: true, message: 'Already at the edge of the list.' }
    const order = rows.slice()
    const [item] = order.splice(index, 1)
    order.splice(target, 0, item!)
    await db.transaction(async (tx) => {
      for (let i = 0; i < order.length; i++) await tx.update(productCategories).set({ sort: (i + 1) * 10 }).where(eq(productCategories.id, order[i]!.id))
    })
    await logActivity(user.id, 'reordered', 'category', id, item!.name)
    revalidatePublic()
    return { ok: true, message: `“${item!.name}” moved ${delta < 0 ? 'up' : 'down'}.` }
  })
}
