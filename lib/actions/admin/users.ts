'use server'

import { and, count, eq, ne } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { destroyUserSessions } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { fieldErrors, passwordSchema, userCreateSchema, userUpdateSchema } from '@/lib/validation'
import { fail, runAction, type ActionResult } from './shared'

async function otherActiveAdmins(exceptId: number) {
  const [{ n }] = await db.select({ n: count() }).from(users).where(and(eq(users.role, 'admin'), eq(users.isActive, true), ne(users.id, exceptId)))
  return n
}

export async function createUserAction(input: unknown): Promise<ActionResult<{ id: number }>> {
  return runAction('users:manage', async (actor) => {
    const parsed = userCreateSchema.safeParse(input)
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const v = parsed.data
    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, v.email)).limit(1)
    if (exists) return fail('A user with this email address already exists.', { email: 'A user with this email address already exists.' }, 'CONFLICT')
    const [row] = await db
      .insert(users)
      .values({ name: v.name, email: v.email, role: v.role, passwordHash: await hashPassword(v.password), passwordChangedAt: new Date() })
      .returning({ id: users.id })
    await logActivity(actor.id, `created (${v.role})`, 'user', row!.id, v.email)
    return { ok: true, message: `Account for ${v.email} created. Share the password through a separate, secure channel.`, data: { id: row!.id } }
  })
}

export async function updateUserAction(id: number, input: unknown): Promise<ActionResult> {
  return runAction('users:manage', async (actor) => {
    const parsed = userUpdateSchema.safeParse(input)
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const v = parsed.data
    const [current] = await db.select().from(users).where(eq(users.id, id)).limit(1)
    if (!current) return fail('This user no longer exists.', undefined, 'CONFLICT')
    if (id === actor.id && (v.role !== current.role || !v.isActive)) {
      return fail('You cannot change your own role or deactivate your own account. Ask another administrator.', undefined, 'INVALID')
    }
    const losesAdmin = current.role === 'admin' && current.isActive && (v.role !== 'admin' || !v.isActive)
    if (losesAdmin && (await otherActiveAdmins(id)) === 0) return fail('At least one active administrator must remain.', undefined, 'INVALID')
    await db.update(users).set({ name: v.name, role: v.role, isActive: v.isActive, updatedAt: new Date() }).where(eq(users.id, id))
    // Role or access changes take effect immediately: end the user's sessions.
    if (!v.isActive || v.role !== current.role) await destroyUserSessions(id)
    const changes = [v.role !== current.role ? `role → ${v.role}` : '', v.isActive !== current.isActive ? (v.isActive ? 'reactivated' : 'deactivated') : '', v.name !== current.name ? 'name' : '']
      .filter(Boolean)
      .join(', ')
    await logActivity(actor.id, `updated${changes ? ` (${changes})` : ''}`, 'user', id, current.email)
    return { ok: true, message: `${current.email} saved.${!v.isActive && current.isActive ? ' The account is deactivated and signed out.' : ''}` }
  })
}

export async function resetUserPasswordAction(id: number, password: unknown): Promise<ActionResult> {
  return runAction('users:manage', async (actor) => {
    const parsed = passwordSchema.safeParse(password)
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid password.', { password: parsed.error.issues[0]?.message ?? 'Invalid password.' })
    const [current] = await db.select({ email: users.email }).from(users).where(eq(users.id, id)).limit(1)
    if (!current) return fail('This user no longer exists.', undefined, 'CONFLICT')
    await db.update(users).set({ passwordHash: await hashPassword(parsed.data), passwordChangedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, id))
    await destroyUserSessions(id, id === actor.id ? actor.sessionId : undefined)
    await logActivity(actor.id, 'reset the password of', 'user', id, current.email)
    return { ok: true, message: `Password for ${current.email} changed. Existing sessions of that account were signed out.` }
  })
}

/** Any signed-in user can change their own password (requires the current password). */
export async function changeOwnPasswordAction(input: { current: string; password: string; confirm: string }): Promise<ActionResult> {
  return runAction('content:manage', async (actor) => {
    const errors: Record<string, string> = {}
    const [me] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, actor.id)).limit(1)
    if (!me || !(await verifyPassword(me.hash, String(input?.current ?? '')))) errors.current = 'The current password is incorrect.'
    const parsed = passwordSchema.safeParse(String(input?.password ?? ''))
    if (!parsed.success) errors.password = parsed.error.issues[0]?.message ?? 'Invalid password.'
    else if (parsed.data === input.current) errors.password = 'Choose a password that is different from the current one.'
    if (String(input?.confirm ?? '') !== String(input?.password ?? '')) errors.confirm = 'The two new passwords do not match.'
    if (Object.keys(errors).length) return fail('Your password was not changed.', errors)
    await db.update(users).set({ passwordHash: await hashPassword(parsed.data!), passwordChangedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, actor.id))
    await destroyUserSessions(actor.id, actor.sessionId)
    await logActivity(actor.id, 'changed their password', 'user', actor.id, actor.email)
    return { ok: true, message: 'Password changed. You stay signed in here; other devices were signed out.' }
  })
}
