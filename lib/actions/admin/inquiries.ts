'use server'

import { eq } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { inquiries, inquiryNotes } from '@/lib/db/schema'
import { inquiryReference } from '@/lib/inquiry-reference'
import { fieldErrors, inquiryNoteSchema, inquiryStatusSchema } from '@/lib/validation'
import { fail, runAction, type ActionResult } from './shared'

export async function setInquiryStatusAction(id: number, status: unknown): Promise<ActionResult> {
  return runAction('inquiries:manage', async (user) => {
    const parsed = inquiryStatusSchema.safeParse(status)
    if (!parsed.success) return fail('Unknown status.')
    const [current] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1)
    if (!current) return fail('This inquiry no longer exists.', undefined, 'CONFLICT')
    const now = new Date()
    const next = parsed.data
    await db
      .update(inquiries)
      .set({
        status: next,
        readAt: next === 'new' ? null : (current.readAt ?? now),
        closedAt: next === 'closed' ? (current.closedAt ?? now) : null,
        updatedAt: now,
      })
      .where(eq(inquiries.id, id))
    const verb = next === 'closed' ? 'closed' : next === 'new' ? 'marked as new' : current.status === 'closed' ? 'reopened' : 'marked as read'
    await logActivity(user.id, verb, 'inquiry', id, inquiryReference(id))
    return { ok: true, message: `${inquiryReference(id)} ${verb}.` }
  })
}

/** Called once when an inquiry is opened in the admin (a POST, so link prefetching never marks anything read). */
export async function markInquiryReadAction(id: number): Promise<ActionResult> {
  return runAction('inquiries:manage', async () => {
    const [current] = await db.select({ status: inquiries.status }).from(inquiries).where(eq(inquiries.id, id)).limit(1)
    if (!current) return fail('This inquiry no longer exists.', undefined, 'CONFLICT')
    if (current.status === 'new') {
      const now = new Date()
      await db.update(inquiries).set({ status: 'read', readAt: now, updatedAt: now }).where(eq(inquiries.id, id))
    }
    return { ok: true, message: '' }
  })
}

export async function addInquiryNoteAction(id: number, input: unknown): Promise<ActionResult> {
  return runAction('inquiries:manage', async (user) => {
    const parsed = inquiryNoteSchema.safeParse(input)
    if (!parsed.success) return fail('Please write a note first.', fieldErrors(parsed.error))
    const [current] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1)
    if (!current) return fail('This inquiry no longer exists.', undefined, 'CONFLICT')
    await db.insert(inquiryNotes).values({ inquiryId: id, authorId: user.id, body: parsed.data.body })
    await db.update(inquiries).set({ updatedAt: new Date() }).where(eq(inquiries.id, id))
    await logActivity(user.id, 'added a note to', 'inquiry', id, inquiryReference(id))
    return { ok: true, message: 'Note added.' }
  })
}

/** Permanent deletion (for example a privacy request). Administrators only. */
export async function deleteInquiryAction(id: number): Promise<ActionResult> {
  return runAction('inquiries:delete', async (user) => {
    const [current] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1)
    if (!current) return fail('This inquiry no longer exists.', undefined, 'CONFLICT')
    await db.delete(inquiries).where(eq(inquiries.id, id))
    await logActivity(user.id, 'deleted', 'inquiry', null, inquiryReference(id))
    return { ok: true, message: `${inquiryReference(id)} was deleted.` }
  })
}
