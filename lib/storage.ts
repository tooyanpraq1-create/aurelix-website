import 'server-only'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp, { type Metadata as SharpMetadata } from 'sharp'

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024
export const DOCUMENT_MAX_BYTES = 20 * 1024 * 1024
export const IMAGE_MAX_DIMENSION = 3200
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
export const ACCEPTED_DOCUMENT_TYPES = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
} as const
export const STORAGE_KEY_PATTERN = /^[a-z0-9]{24}\.(webp|pdf|docx|xlsx)$/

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

function resolveKey(key: string) {
  if (!STORAGE_KEY_PATTERN.test(key)) throw new UploadError('Invalid storage key')
  return path.join(uploadDir(), key)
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
  if (buffer.byteLength === 0) throw new UploadError('The file is empty.')
  if (buffer.byteLength > IMAGE_MAX_BYTES) throw new UploadError('Images must be 10 MB or smaller.')
  let meta: SharpMetadata
  try {
    meta = await sharp(buffer, { limitInputPixels: 80_000_000 }).metadata()
  } catch {
    throw new UploadError('The file is not a valid image.')
  }
  if (!meta.format || !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(meta.format)) {
    throw new UploadError('Only JPEG, PNG, WebP or AVIF images are allowed.')
  }
  const output = await sharp(buffer, { limitInputPixels: 80_000_000 })
    .rotate()
    .resize({ width: IMAGE_MAX_DIMENSION, height: IMAGE_MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100, effort: 4 })
    .toBuffer({ resolveWithObject: true })
  const storageKey = newKey('webp')
  await mkdir(uploadDir(), { recursive: true })
  await writeFile(resolveKey(storageKey), output.data, { flag: 'wx' })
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
  if (buffer.byteLength === 0) throw new UploadError('The file is empty.')
  if (buffer.byteLength > DOCUMENT_MAX_BYTES) throw new UploadError('Documents must be 20 MB or smaller.')
  const mimeType = detectDocument(buffer)
  if (!mimeType) throw new UploadError('Only PDF, Word (.docx) or Excel (.xlsx) documents without macros are allowed.')
  const storageKey = newKey(ACCEPTED_DOCUMENT_TYPES[mimeType])
  await mkdir(uploadDir(), { recursive: true })
  await writeFile(resolveKey(storageKey), buffer, { flag: 'wx' })
  return { storageKey, mimeType, sizeBytes: buffer.byteLength, width: null, height: null }
}

export async function readStoredFile(key: string) {
  const file = resolveKey(key)
  const info = await stat(file)
  return { data: await readFile(file), size: info.size }
}

export async function deleteStoredFile(key: string) {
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
