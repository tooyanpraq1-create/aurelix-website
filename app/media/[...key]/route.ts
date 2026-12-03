import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { readStoredFile, safeDownloadName, STORAGE_KEY_PATTERN } from '@/lib/storage'

/**
 * Serves uploaded files. Only keys that exist in the media table are served; keys are random
 * and change whenever a file is replaced, so responses can be cached as immutable.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await ctx.params
  const key = parts.join('/')
  if (parts.length !== 1 || !STORAGE_KEY_PATTERN.test(key)) return new Response('Not found', { status: 404 })
  const [row] = await db
    .select({ mimeType: media.mimeType, kind: media.kind, fileName: media.fileName })
    .from(media)
    .where(eq(media.storageKey, key))
    .limit(1)
  if (!row) return new Response('Not found', { status: 404 })
  const file = await readStoredFile(key)
  if (!file) return new Response('Not found', { status: 404 })
  const headers = new Headers({
    'Content-Type': row.mimeType,
    'Content-Length': String(file.size),
    // s-maxage lets a CDN in front of the site (Vercel's, for example) keep the file too, so it is read from
    // storage only once per edge location instead of on every request.
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
  })
  if (row.kind === 'document') {
    const name = safeDownloadName(row.fileName)
    headers.set('Content-Disposition', `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(row.fileName)}`)
  } else {
    headers.set('Content-Disposition', 'inline')
  }
  return new Response(new Uint8Array(file.data), { headers })
}
