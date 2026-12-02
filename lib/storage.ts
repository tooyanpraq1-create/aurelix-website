import 'server-only'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp, { type Metadata as SharpMetadata, type OutputInfo } from 'sharp'
import { formatLimit, mediaStorage, uploadLimits } from '@/lib/runtime-env'

export const IMAGE_MAX_DIMENSION = 3200
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
export const ACCEPTED_DOCUMENT_TYPES = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
} as const
export const STORAGE_KEY_PATTERN = /^[a-z0-9]{24}\.(webp|pdf|docx|xlsx)$/
/** WebP qualities tried in turn until a converted image fits within the upload limit. */
const WEBP_QUALITIES = [88, 75, 60]

export class UploadError extends Error {}

export function uploadDir() {
  const dir = process.env.UPLOAD_DIR || 'storage/uploads'
  // The upload folder is runtime data, not part of the build: keep the bundler from tracing the whole project.
  return path.isAbsolute(dir) ? dir : path.join(/*turbopackIgnore: true*/ process.cwd(), dir)
}

function newKey(ext: string) {
  // 24 lowercase alphanumeric characters (~120 bits) – unguessable and safe as a file name.
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = randomBytes(24)
  let key = ''
  for (const b of bytes) key += alphabet[b % alphabet.length]
  return `${key}.${ext}`
}

function assertKey(key: string) {
  if (!STORAGE_KEY_PATTERN.test(key)) throw new UploadError('Invalid storage key')
}

function resolveKey(key: string) {
  assertKey(key)
  return path.join(uploadDir(), key)
}

/*
 * Storage drivers (MEDIA_STORAGE): "disk" keeps files in UPLOAD_DIR, "database" in the media_files table
 * (the default on Vercel, where functions have no persistent disk). Keys are the same in both.
 */
const databaseDriver = () => import('./storage-db')

async function writeStoredFile(key: string, data: Buffer) {
  assertKey(key)
  if (mediaStorage() === 'database') {
    await (await databaseDriver()).writeDbFile(key, data)
    return
  }
  await mkdir(uploadDir(), { recursive: true })
  await writeFile(resolveKey(key), data, { flag: 'wx' })
}

export type StoredFile = {
  storageKey: string
  mimeType: string
  sizeBytes: number
  width: number | null
  height: number | null
}

/**
 * Images are decoded with sharp (so only real raster images pass, regardless of the declared type
 * or extension), auto-rotated, stripped of metadata (EXIF/GPS), limited to 3200 px and re-encoded as WebP.
 * SVG and every other format is rejected.
 */
export async function storeImage(buffer: Buffer): Promise<StoredFile> {
  const { imageBytes } = uploadLimits()
  if (buffer.byteLength === 0) throw new UploadError('The file is empty.')
  if (buffer.byteLength > imageBytes) throw new UploadError(`Images must be ${formatLimit(imageBytes)} or smaller.`)
  let meta: SharpMetadata
  try {
    meta = await sharp(buffer, { limitInputPixels: 80_000_000 }).metadata()
  } catch {
    throw new UploadError('The file is not a valid image.')
  }
  if (!meta.format || !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(meta.format)) {
    throw new UploadError('Only JPEG, PNG, WebP or AVIF images are allowed.')
  }
  // Very detailed images can grow when converted; the stored file must also stay within the limit.
  let output: { data: Buffer; info: OutputInfo } | undefined
  for (const quality of WEBP_QUALITIES) {
    output = await sharp(buffer, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: IMAGE_MAX_DIMENSION, height: IMAGE_MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, alphaQuality: 100, effort: 4 })
      .toBuffer({ resolveWithObject: true })
    if (output.info.size <= imageBytes) break
  }
  if (!output || output.info.size > imageBytes) {
    throw new UploadError(`This image is too detailed to store within ${formatLimit(imageBytes)}. Use a smaller image.`)
  }
  const storageKey = newKey('webp')
  await writeStoredFile(storageKey, output.data)
  return {
    storageKey,
    mimeType: 'image/webp',
    sizeBytes: output.info.size,
    width: output.info.width,
    height: output.info.height,
  }
}

function detectDocument(buffer: Buffer): keyof typeof ACCEPTED_DOCUMENT_TYPES | null {
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf'
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    const text = buffer.toString('latin1')
    if (!text.includes('[Content_Types].xml')) return null
    if (text.includes('vbaProject')) return null // macro-enabled documents are refused
    if (text.includes('word/')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    if (text.includes('xl/')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  }
  return null
}

/** Documents: only PDF, DOCX and XLSX, identified by their content (magic bytes), never by extension. */
export async function storeDocument(buffer: Buffer): Promise<StoredFile> {
  const { documentBytes } = uploadLimits()
  if (buffer.byteLength === 0) throw new UploadError('The file is empty.')
  if (buffer.byteLength > documentBytes) throw new UploadError(`Documents must be ${formatLimit(documentBytes)} or smaller.`)
  const mimeType = detectDocument(buffer)
  if (!mimeType) throw new UploadError('Only PDF, Word (.docx) or Excel (.xlsx) documents without macros are allowed.')
  const storageKey = newKey(ACCEPTED_DOCUMENT_TYPES[mimeType])
  await writeStoredFile(storageKey, buffer)
  return { storageKey, mimeType, sizeBytes: buffer.byteLength, width: null, height: null }
}

/** The stored contents, or null when no file exists under this key. */
export async function readStoredFile(key: string): Promise<{ data: Buffer; size: number } | null> {
  assertKey(key)
  let data: Buffer | null
  if (mediaStorage() === 'database') {
    data = await (await databaseDriver()).readDbFile(key)
  } else {
    try {
      data = await readFile(resolveKey(key))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw err
    }
  }
  return data ? { data, size: data.byteLength } : null
}

/** Best effort: used when content is deleted or replaced, and to undo a store whose database record failed. */
export async function deleteStoredFile(key: string) {
  if (mediaStorage() === 'database') {
    try {
      await (await databaseDriver()).deleteDbFile(key)
    } catch (err) {
      console.error('[storage] could not delete stored file', key, err)
    }
    return
  }
  try {
    await unlink(resolveKey(key))
  } catch {
    /* already gone */
  }
}

export function mediaUrl(storageKey: string) {
  return `/media/${storageKey}`
}

export function safeDownloadName(name: string) {
  return name.replace(/[^\w.\- ()]+/g, '_').slice(0, 120) || 'file'
}
