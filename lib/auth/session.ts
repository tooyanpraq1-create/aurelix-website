import 'server-only'
import { cookies, headers } from 'next/headers'
import { cache } from 'react'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lt, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { cookieSecure } from '@/lib/runtime-env'
import { clientIpFrom } from './client-ip'
import { SESSION_COOKIE } from './constants'

export { SESSION_COOKIE }
/** Absolute lifetime of a session (OWASP: bound the total session duration). */
const ABSOLUTE_TTL_MS = 12 * 60 * 60 * 1000
/** Idle timeout: the session ends after this much inactivity. */
const IDLE_TTL_MS = 2 * 60 * 60 * 1000
/** Only extend the idle window when this much of it has passed, to avoid a DB write per request. */
const IDLE_REFRESH_MS = 5 * 60 * 1000

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function getClientIp(): Promise<string> {
  const h = await headers()
  return clientIpFrom(h.get('x-forwarded-for'), h.get('x-real-ip'))
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url') // 256 bits of entropy
  const now = Date.now()
  const h = await headers()
  const expiresAt = new Date(now + ABSOLUTE_TTL_MS)
  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    idleExpiresAt: new Date(now + IDLE_TTL_MS),
    ip: await getClientIp(),
    userAgent: (h.get('user-agent') ?? '').slice(0, 300),
  })
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    expires: expiresAt,
  })
  // Opportunistic cleanup of expired sessions.
  await db.delete(sessions).where(or(lt(sessions.expiresAt, new Date()), lt(sessions.idleExpiresAt, new Date())))
}

export type SessionUser = {
  id: number
  email: string
  name: string
  role: 'admin' | 'editor'
  sessionId: string
}

/**
 * Validates the session cookie against the database. Cached per request.
 * Returns null for missing, unknown, expired, idle-expired sessions and for deactivated users.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token || token.length > 200) return null
  const id = hashToken(token)
  const now = new Date()
  const rows = await db
    .select({
      sessionId: sessions.id,
      idleExpiresAt: sessions.idleExpiresAt,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, now), gt(sessions.idleExpiresAt, now)))
    .limit(1)
  const row = rows[0]
  if (!row || !row.isActive) return null

  // Sliding idle timeout (never beyond the absolute expiry).
  if (row.idleExpiresAt.getTime() - now.getTime() < IDLE_TTL_MS - IDLE_REFRESH_MS) {
    const next = new Date(Math.min(now.getTime() + IDLE_TTL_MS, row.expiresAt.getTime()))
    await db.update(sessions).set({ idleExpiresAt: next }).where(eq(sessions.id, id))
  }
  return { id: row.userId, email: row.email, name: row.name, role: row.role, sessionId: row.sessionId }
})

export async function destroyCurrentSession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
  jar.delete(SESSION_COOKIE)
}

export async function destroyUserSessions(userId: number, exceptSessionId?: string) {
  const all = await db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, userId))
  for (const s of all) {
    if (s.id !== exceptSessionId) await db.delete(sessions).where(eq(sessions.id, s.id))
  }
}
