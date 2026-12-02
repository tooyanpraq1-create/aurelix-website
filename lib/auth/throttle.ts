import 'server-only'
import { and, count, eq, gt } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loginAttempts } from '@/lib/db/schema'

const WINDOW_MS = 15 * 60 * 1000
export const MAX_FAILURES_PER_ACCOUNT = 5
export const MAX_FAILURES_PER_IP = 20

/**
 * Failed-login protection (OWASP Authentication Cheat Sheet): after 5 failures for one account or
 * 20 failures from one IP within 15 minutes, further attempts are refused until the window passes.
 * Stored in PostgreSQL so it survives restarts and works across instances.
 */
export async function isLoginBlocked(email: string, ip: string) {
  const since = new Date(Date.now() - WINDOW_MS)
  const [byEmail] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.email, email), eq(loginAttempts.success, false), gt(loginAttempts.createdAt, since)))
  const [byIp] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.success, false), gt(loginAttempts.createdAt, since)))
  return (byEmail?.n ?? 0) >= MAX_FAILURES_PER_ACCOUNT || (byIp?.n ?? 0) >= MAX_FAILURES_PER_IP
}

export async function recordLoginAttempt(email: string, ip: string, success: boolean) {
  await db.insert(loginAttempts).values({ email, ip, success })
  if (success) {
    // A successful login clears the account's recent failures.
    await db.delete(loginAttempts).where(and(eq(loginAttempts.email, email), eq(loginAttempts.success, false)))
  }
}
