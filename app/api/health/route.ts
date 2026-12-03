import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

/**
 * Health check for uptime monitors. It is also called once a day by the Vercel cron job in vercel.json: a few
 * small queries count as database activity, so a free Supabase project is not paused while nobody edits the site.
 * Reveals nothing but "ok" or "unavailable".
 */
export async function GET() {
  try {
    await db.execute(sql`SELECT 1`)
    await db.execute(sql`SELECT count(*) FROM pages WHERE status = 'published'`)
    await db.execute(sql`SELECT count(*) FROM products WHERE status = 'published'`)
    return Response.json({ status: 'ok' }, { headers: NO_STORE })
  } catch (err) {
    console.error('[health] database check failed', err)
    return Response.json({ status: 'unavailable' }, { status: 503, headers: NO_STORE })
  }
}
