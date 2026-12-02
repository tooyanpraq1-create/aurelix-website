'use server'

import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { verifyAgainstDummy, verifyPassword } from '@/lib/auth/password'
import { createSession, destroyCurrentSession, getClientIp, getSessionUser } from '@/lib/auth/session'
import { isLoginBlocked, recordLoginAttempt } from '@/lib/auth/throttle'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { safeNext } from '@/lib/auth/safe-next'

export type LoginState = { error?: string; email?: string }

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200),
  password: z.string().max(200),
})

const GENERIC_ERROR = 'The email or password is incorrect.'

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get('email') ?? '', password: formData.get('password') ?? '' })
  if (!parsed.success || !parsed.data.email || !parsed.data.password) {
    return { error: 'Enter your email address and password.', email: String(formData.get('email') ?? '').slice(0, 200) }
  }
  const { email, password } = parsed.data
  const ip = await getClientIp()

  if (await isLoginBlocked(email, ip)) {
    // Same message whether or not the account exists.
    return { error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.', email }
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  let ok = false
  if (user) {
    ok = await verifyPassword(user.passwordHash, password)
  } else {
    // Spend the same time as a real verification so response timing does not reveal unknown accounts.
    await verifyAgainstDummy(password)
  }

  if (!user || !ok || !user.isActive) {
    await recordLoginAttempt(email, ip, false)
    return { error: GENERIC_ERROR, email }
  }

  await recordLoginAttempt(email, ip, true)
  await createSession(user.id)
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id))
  await logActivity(user.id, 'signed in', 'user', user.id, user.email)
  redirect(safeNext(formData.get('next')))
}

export async function logout() {
  const user = await getSessionUser()
  await destroyCurrentSession()
  if (user) await logActivity(user.id, 'signed out', 'user', user.id, user.email)
  redirect('/admin/login?signedOut=1')
}
