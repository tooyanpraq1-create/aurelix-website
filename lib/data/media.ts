import 'server-only'
import { inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'

export type MediaRef = {
  id: number
  url: string
  width: number | null
  height: number | null
  altEn: string
  altTh: string
  kind: 'image' | 'document'
  fileName: string
  mimeType: string
  sizeBytes: number
}

export type MediaMap = Map<number, MediaRef>

export function toMediaRef(row: typeof media.$inferSelect): MediaRef {
  return {
    id: row.id,
    url: mediaUrl(row.storageKey),
    width: row.width,
    height: row.height,
    altEn: row.altEn,
    altTh: row.altTh,
    kind: row.kind,
    fileName: row.fileName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
  }
}

export async function getMediaMap(ids: Array<number | null | undefined>): Promise<MediaMap> {
  const unique = [...new Set(ids.filter((v): v is number => typeof v === 'number'))]
  const map: MediaMap = new Map()
  if (unique.length === 0) return map
  const rows = await db.select().from(media).where(inArray(media.id, unique))
  for (const r of rows) map.set(r.id, toMediaRef(r))
  return map
}

export async function getMediaRef(id: number | null | undefined): Promise<MediaRef | null> {
  if (!id) return null
  return (await getMediaMap([id])).get(id) ?? null
}
