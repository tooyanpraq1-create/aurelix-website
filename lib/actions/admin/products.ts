'use server'

import { and, eq, inArray, ne, or } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media, productCategories, productDocuments, productImages, productRelations, products, productSpecs } from '@/lib/db/schema'
import { fieldErrors, productSchema } from '@/lib/validation'
import { fail, INTENTS, intentMessage, revalidatePublic, runAction, statusForIntent, type ActionResult, type Intent } from './shared'

export async function saveProductAction(id: number | null, input: unknown, intent: Intent): Promise<ActionResult<{ id: number }>> {
  return runAction('content:manage', async (user) => {
    if (!INTENTS.includes(intent)) return fail('Unknown action.')
    const current = id ? (await db.select().from(products).where(eq(products.id, id)).limit(1))[0] : null
    if (id && !current) return fail('This product no longer exists. It may have been deleted by someone else.', undefined, 'CONFLICT')

    const status = statusForIntent(intent, current?.status ?? null)
    const parsed = productSchema.safeParse({ ...(input as object), status })
    if (!parsed.success) {
      return fail(status === 'published' ? 'The product cannot be published yet. Please complete the highlighted fields.' : 'Please correct the highlighted fields.', fieldErrors(parsed.error))
    }
    const v = parsed.data

    // Uniqueness (friendly messages; the database constraint still guards against races).
    const clash = await db
      .select({ id: products.id, sku: products.sku, slug: products.slug })
      .from(products)
      .where(and(or(eq(products.sku, v.sku), eq(products.slug, v.slug)), id ? ne(products.id, id) : undefined))
    const errors: Record<string, string> = {}
    if (clash.some((c) => c.sku === v.sku)) errors.sku = 'This SKU is already used by another product.'
    if (clash.some((c) => c.slug === v.slug)) errors.slug = 'This URL slug is already used by another product.'

    // References must exist and be of the right kind.
    let category: { id: number; status: string; nameEn: string } | undefined
    if (v.categoryId) {
      category = (await db.select({ id: productCategories.id, status: productCategories.status, nameEn: productCategories.nameEn }).from(productCategories).where(eq(productCategories.id, v.categoryId)).limit(1))[0]
      if (!category) errors.categoryId = 'This category no longer exists.'
    }
    const imageIds = [...new Set(v.imageIds)]
    const docIds = [...new Set(v.documents.map((d) => d.mediaId))]
    const mediaIds = [...new Set([...imageIds, ...docIds, ...(v.ogImageId ? [v.ogImageId] : [])])]
    const mediaRows = mediaIds.length ? await db.select({ id: media.id, kind: media.kind }).from(media).where(inArray(media.id, mediaIds)) : []
    const kindOf = new Map(mediaRows.map((m) => [m.id, m.kind]))
    if (imageIds.some((m) => kindOf.get(m) !== 'image')) errors.imageIds = 'One of the images no longer exists in the media library.'
    v.documents.forEach((d, i) => {
      if (kindOf.get(d.mediaId) !== 'document') errors[`documents.${i}.mediaId`] = 'Choose a PDF, Word or Excel file from the media library.'
    })
    if (v.ogImageId && kindOf.get(v.ogImageId) !== 'image') errors.ogImageId = 'The sharing image must be an image.'
    const relatedIds = [...new Set(v.relatedIds)].filter((r) => r !== id)
    if (relatedIds.length) {
      const found = await db.select({ id: products.id }).from(products).where(inArray(products.id, relatedIds))
      if (found.length !== relatedIds.length) errors.relatedIds = 'One of the related products no longer exists.'
    }
    if (Object.keys(errors).length) return fail('Please correct the highlighted fields.', errors, errors.sku || errors.slug ? 'CONFLICT' : 'INVALID')

    const now = new Date()
    const values = {
      sku: v.sku,
      slug: v.slug,
      categoryId: v.categoryId,
      nameEn: v.nameEn,
      nameTh: v.nameTh,
      summaryEn: v.summaryEn,
      summaryTh: v.summaryTh,
      descriptionEn: v.descriptionEn,
      descriptionTh: v.descriptionTh,
      applicationsEn: v.applicationsEn,
      applicationsTh: v.applicationsTh,
      status,
      seoTitleEn: v.seoTitleEn,
      seoTitleTh: v.seoTitleTh,
      seoDescriptionEn: v.seoDescriptionEn,
      seoDescriptionTh: v.seoDescriptionTh,
      noindex: v.noindex,
      ogImageId: v.ogImageId,
      publishedAt: status === 'published' ? (current?.publishedAt ?? now) : (current?.publishedAt ?? null),
      updatedBy: user.id,
      updatedAt: now,
    }

    const savedId = await db.transaction(async (tx) => {
      let pid = id
      if (pid) {
        await tx.update(products).set(values).where(eq(products.id, pid))
      } else {
        const [row] = await tx.insert(products).values({ ...values, createdBy: user.id }).returning({ id: products.id })
        pid = row!.id
      }
      await tx.delete(productImages).where(eq(productImages.productId, pid))
      if (imageIds.length) await tx.insert(productImages).values(imageIds.map((mediaId, sort) => ({ productId: pid!, mediaId, sort })))
      await tx.delete(productSpecs).where(eq(productSpecs.productId, pid))
      if (v.specs.length) await tx.insert(productSpecs).values(v.specs.map((s, sort) => ({ productId: pid!, ...s, sort })))
      await tx.delete(productDocuments).where(eq(productDocuments.productId, pid))
      if (v.documents.length) await tx.insert(productDocuments).values(v.documents.map((d, sort) => ({ productId: pid!, ...d, sort })))
      await tx.delete(productRelations).where(eq(productRelations.productId, pid))
      if (relatedIds.length) await tx.insert(productRelations).values(relatedIds.map((relatedProductId, sort) => ({ productId: pid!, relatedProductId, sort })))
      return pid
    })

    const verb = !current ? (status === 'published' ? 'created and published' : 'created') : intent === 'save' ? 'updated' : `${status === 'published' ? 'published' : status === 'draft' ? 'moved to draft' : status}`
    await logActivity(user.id, verb, 'product', savedId, `${v.sku} · ${v.nameEn}`)
    revalidatePublic()

    let message = !current && intent === 'save' ? 'Product created as a draft.' : intentMessage(intent, `“${v.nameEn}”`)
    if (status === 'published' && category && category.status !== 'published') {
      message += ` Note: its category “${category.nameEn}” is not published, so the product stays hidden until the category is published.`
    }
    return { ok: true, message, data: { id: savedId } }
  })
}

export async function deleteProductAction(id: number): Promise<ActionResult> {
  return runAction('content:manage', async (user) => {
    const [current] = await db.select({ id: products.id, status: products.status, sku: products.sku, nameEn: products.nameEn }).from(products).where(eq(products.id, id)).limit(1)
    if (!current) return fail('This product no longer exists.', undefined, 'CONFLICT')
    if (current.status === 'published') return fail('Unpublish or archive the product before deleting it.', undefined, 'CONFLICT')
    await db.delete(products).where(eq(products.id, id))
    await logActivity(user.id, 'deleted', 'product', id, `${current.sku} · ${current.nameEn}`)
    revalidatePublic()
    return { ok: true, message: `“${current.nameEn}” was deleted.` }
  })
}
