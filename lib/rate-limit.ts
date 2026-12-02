import 'server-only'
import { sql } from 'drizzle-orm'
import { createHmac } from 'node:crypto'
import { db } from '@/lib/db'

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

/** Visitor IPs are never stored in clear text — only as a keyed hash. */
export function hashIp(ip: string) {
  const secret = process.env.IP_HASH_SECRET
  if (!secret) throw new Error('IP_HASH_SECRET is not set. Add a long random value to the environment (see .env.example).')
  return createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32)
}
