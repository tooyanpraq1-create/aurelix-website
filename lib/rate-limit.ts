import 'server-only'
import { sql } from 'drizzle-orm'
import { createHash, createHmac } from 'node:crypto'
import { db } from '@/lib/db'
import { databaseUrl } from '@/lib/runtime-env'

/**
 * Fixed-window rate limiter stored in PostgreSQL (survives restarts, shared between instances).
 * Returns true when the request is allowed.
 */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const result = await db.execute<{ count: number }>(sql`
    INSERT INTO rate_limits (key, count, window_start)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) THEN now() ELSE rate_limits.window_start END
    RETURNING count
  `)
  const count = Number(result.rows[0]?.count ?? 0)
  return count <= limit
}

/**
 * Key for hashing visitor IPs: IP_HASH_SECRET. Without it, a key is derived from the database connection URL,
 * whose password is not stored in the database, so a copy of the data alone still cannot reverse the hashes.
 * Changing the key only restarts the rate-limit windows.
 */
function ipHashKey() {
  const secret = process.env.IP_HASH_SECRET?.trim()
  if (secret) return secret
  const url = databaseUrl()
  if (!url) throw new Error('IP_HASH_SECRET is not set. Add a long random value to the environment (see .env.example).')
  return createHash('sha256').update(`aurelix:ip-hash:v1:${url}`).digest('hex')
}

/** Visitor IPs are never stored in clear text — only as a keyed hash. */
export function hashIp(ip: string) {
  return createHmac('sha256', ipHashKey()).update(ip).digest('hex').slice(0, 32)
}
