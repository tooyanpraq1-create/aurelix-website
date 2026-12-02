import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { mediaFiles } from '@/lib/db/schema'

/**
 * Database driver of lib/storage.ts (MEDIA_STORAGE=database): file contents live in the media_files table.
 * Loaded on demand, so disk storage and the unit tests never open a database connection.
 */
export async function writeDbFile(key: string, data: Buffer) {
  await db.insert(mediaFiles).values({ storageKey: key, data })
}

export async function readDbFile(key: string): Promise<Buffer | null> {
  const [row] = await db.select({ data: mediaFiles.data }).from(mediaFiles).where(eq(mediaFiles.storageKey, key)).limit(1)
  return row?.data ?? null
}

export async function deleteDbFile(key: string) {
  await db.delete(mediaFiles).where(eq(mediaFiles.storageKey, key))
}
