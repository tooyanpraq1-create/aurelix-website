'use server'

import { and, desc, eq, ilike, or, sql } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { getMediaUsageMap, toMediaInfo } from '@/lib/data/admin-media'
import type { MediaInfo } from '@/components/admin/editor-kit'
import { deleteStoredFile, storeDocument, storeImage, UploadError, type StoredFile } from '@/lib/storage'
import { fieldErrors, mediaMetaSchema } from '@/lib/validation'
import { fail, revalidatePublic, runAction, type ActionResult } from './shared'

const PAGE_SIZE = 24

/** Used by the media picker dialog inside editors. */
export async function listMediaAction(opts: { kind?: 'image' | 'document'; q?: string; offset?: number }): Promise<ActionResult<{ items: MediaInfo[]; total: number }>> {
  return runAction('media:manage', async () => {
    const q = (opts.q ?? '').trim().slice(0, 100)
    const offset = Math.max(0, Math.min(10_000, Math.floor(Number(opts.offset) || 0)))
    const conditions = [
      opts.kind ? eq(media.kind, opts.kind) : undefined,
      q ? or(ilike(media.fileName, `%${q}%`), ilike(media.title, `%${q}%`), ilike(media.altEn, `%${q}%`), ilike(media.altTh, `%${q}%`)) : undefined,
    ].filter(Boolean)
    const where = conditions.length ? and(...conditions) : undefined
    const [rows, [{ n }]] = await Promise.all([
      db.select().from(media).where(where).orderBy(desc(media.createdAt), desc(media.id)).limit(PAGE_SIZE).offset(offset),
      db.select({ n: sql<number>`count(*)::int` }).from(media).where(where),
    ])
    return { ok: true, message: '', data: { items: rows.map(toMediaInfo), total: n } }
  })
}

function baseName(name: string) {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 160)
}

function displayFileName(original: string, stored: StoredFile) {
  const ext = stored.storageKey.split('.').pop()!
  const stem = original
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .trim()
    .slice(0, 100)
  return `${stem || 'file'}.${ext}`
}

async function storeByKind(file: File, kind: 'image' | 'document' | 'auto'): Promise<{ stored: StoredFile; kind: 'image' | 'document' }> {
  const buffer = Buffer.from(await file.arrayBuffer())
  if (kind === 'image') return { stored: await storeImage(buffer), kind: 'image' }
  if (kind === 'document') return { stored: await storeDocument(buffer), kind: 'document' }
  // Auto: decide by content, never by the declared type or file extension.
  const head = buffer.subarray(0, 4)
  const looksLikeDocument = head.toString('latin1') === '%PDF' || (head[0] === 0x50 && head[1] === 0x4b)
  return looksLikeDocument ? { stored: await storeDocument(buffer), kind: 'document' } : { stored: await storeImage(buffer), kind: 'image' }
}

export async function uploadMediaAction(formData: FormData): Promise<ActionResult<{ items: MediaInfo[]; failed: { name: string; message: string }[] }>> {
  return runAction('media:manage', async (user) => {
    const kindRaw = String(formData.get('kind') ?? 'auto')
    const kind = kindRaw === 'image' || kindRaw === 'document' ? kindRaw : 'auto'
    const files = formData.getAll('files').filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f && (f as File).size > 0)
    if (files.length === 0) return fail('Choose at least one file to upload.')
    if (files.length > 10) return fail('Upload at most 10 files at a time.')

    const items: MediaInfo[] = []
    const failed: { name: string; message: string }[] = []
    for (const file of files) {
      const name = (file.name || 'file').slice(0, 200)
      try {
        const { stored, kind: actualKind } = await storeByKind(file, kind)
        try {
          const [row] = await db
            .insert(media)
            .values({
              kind: actualKind,
              storageKey: stored.storageKey,
              fileName: displayFileName(name, stored),
              originalName: name,
              title: baseName(name),
              mimeType: stored.mimeType,
              sizeBytes: stored.sizeBytes,
              width: stored.width,
              height: stored.height,
              uploadedBy: user.id,
            })
            .returning()
          items.push(toMediaInfo(row!))
          await logActivity(user.id, 'uploaded', 'media', row!.id, row!.fileName)
        } catch (err) {
          await deleteStoredFile(stored.storageKey)
          throw err
        }
      } catch (err) {
        failed.push({ name, message: err instanceof UploadError ? err.message : 'The file could not be stored.' })
        if (!(err instanceof UploadError)) console.error('[media upload]', err)
      }
    }
    if (items.length === 0) {
      return { ok: false, code: 'INVALID', message: failed.length === 1 ? `${failed[0]!.name}: ${failed[0]!.message}` : `None of the files could be uploaded. ${failed.map((f) => `${f.name}: ${f.message}`).join(' ')}` }
    }
    const message =
      failed.length === 0
        ? `${items.length} file${items.length === 1 ? '' : 's'} uploaded.`
        : `${items.length} uploaded, ${failed.length} refused: ${failed.map((f) => `${f.name} (${f.message})`).join('; ')}`
    return { ok: true, message, data: { items, failed } }
  })
}

export async function updateMediaAction(id: number, input: unknown): Promise<ActionResult> {
  return runAction('media:manage', async (user) => {
    const parsed = mediaMetaSchema.safeParse(input)
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const [row] = await db
      .update(media)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(media.id, id))
      .returning({ id: media.id, fileName: media.fileName })
    if (!row) return fail('This file no longer exists.', undefined, 'CONFLICT')
    await logActivity(user.id, 'updated', 'media', id, row.fileName)
    revalidatePublic() // alternative text is rendered on public pages
    return { ok: true, message: 'File details saved.' }
  })
}

/** Replaces the file but keeps the media record, so every page that uses it shows the new file. */
export async function replaceMediaAction(id: number, formData: FormData): Promise<ActionResult> {
  return runAction('media:manage', async (user) => {
    const [current] = await db.select().from(media).where(eq(media.id, id)).limit(1)
    if (!current) return fail('This file no longer exists.', undefined, 'CONFLICT')
    const file = formData.get('file')
    if (!file || typeof file !== 'object' || !('arrayBuffer' in file) || (file as File).size === 0) return fail('Choose a replacement file.')
    const { stored } = await storeByKind(file as File, current.kind)
    try {
      await db
        .update(media)
        .set({
          storageKey: stored.storageKey,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
          width: stored.width,
          height: stored.height,
          originalName: ((file as File).name || current.originalName).slice(0, 200),
          fileName: displayFileName(current.fileName, stored),
          updatedAt: new Date(),
        })
        .where(eq(media.id, id))
    } catch (err) {
      await deleteStoredFile(stored.storageKey)
      throw err
    }
    await deleteStoredFile(current.storageKey)
    await logActivity(user.id, 'replaced file of', 'media', id, current.fileName)
    revalidatePublic()
    return { ok: true, message: 'File replaced. Every page that uses it now shows the new version.' }
  })
}

export async function deleteMediaAction(id: number): Promise<ActionResult> {
  return runAction('media:manage', async (user) => {
    const [current] = await db.select().from(media).where(eq(media.id, id)).limit(1)
    if (!current) return fail('This file no longer exists.', undefined, 'CONFLICT')
    const usage = (await getMediaUsageMap()).get(id) ?? []
    if (usage.length > 0) {
      return fail(`This file is still used in ${usage.length} place${usage.length === 1 ? '' : 's'}. Remove it from that content first.`, undefined, 'CONFLICT')
    }
    await db.delete(media).where(eq(media.id, id))
    await deleteStoredFile(current.storageKey)
    await logActivity(user.id, 'deleted', 'media', id, current.fileName)
    return { ok: true, message: `${current.fileName} was deleted.` }
  })
}
