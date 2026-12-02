import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { deleteStoredFile, readStoredFile, safeDownloadName, storeDocument, storeImage, STORAGE_KEY_PATTERN, UploadError } from '@/lib/storage'

// Stand-in for the media_files table used with MEDIA_STORAGE=database.
const dbFiles = vi.hoisted(() => new Map<string, Buffer>())
vi.mock('@/lib/storage-db', () => ({
  writeDbFile: async (key: string, data: Buffer) => {
    if (dbFiles.has(key)) throw new Error('duplicate key')
    dbFiles.set(key, data)
  },
  readDbFile: async (key: string) => dbFiles.get(key) ?? null,
  deleteDbFile: async (key: string) => {
    dbFiles.delete(key)
  },
}))

let dir = ''
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'aurelix-upload-test-'))
  process.env.UPLOAD_DIR = dir
})
afterAll(async () => {
  await rm(dir, { recursive: true, force: true })
})

async function png(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: { r: 20, g: 90, b: 200 } } })
    .png()
    .toBuffer()
}

describe('image uploads', () => {
  it('re-encodes real images as WebP with an unguessable file name', async () => {
    const stored = await storeImage(await png(64, 48))
    expect(stored.mimeType).toBe('image/webp')
    expect(stored.storageKey).toMatch(STORAGE_KEY_PATTERN)
    expect([stored.width, stored.height]).toEqual([64, 48])
    expect(await readdir(dir)).toContain(stored.storageKey)
  })
  it('limits very large images to 3200 px', async () => {
    const stored = await storeImage(await png(4000, 1000))
    expect(stored.width).toBe(3200)
  })
  it('rejects SVG, HTML and executables, whatever the file is called', async () => {
    const samples = [
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'),
      Buffer.from('<!doctype html><script>alert(1)</script>'),
      Buffer.from('MZ\x90\x00\x03\x00\x00\x00 this is an executable'),
      Buffer.alloc(0),
    ]
    for (const buffer of samples) await expect(storeImage(buffer)).rejects.toBeInstanceOf(UploadError)
  })
})

describe('document uploads', () => {
  it('accepts PDFs identified by their content', async () => {
    const stored = await storeDocument(Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'))
    expect(stored.mimeType).toBe('application/pdf')
    expect(stored.storageKey.endsWith('.pdf')).toBe(true)
  })
  it('rejects executables, scripts and macro-enabled Office files', async () => {
    const macroDocx = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('[Content_Types].xml word/document.xml word/vbaProject.bin')])
    for (const buffer of [Buffer.from('MZ executable'), Buffer.from('#!/bin/sh\nrm -rf /'), macroDocx]) {
      await expect(storeDocument(buffer)).rejects.toBeInstanceOf(UploadError)
    }
  })
})

describe('download names', () => {
  it('keeps names safe for the Content-Disposition header', () => {
    const name = safeDownloadName('../../etc/passwd"\r\nX-Injected: 1.pdf')
    expect(name).not.toMatch(/[\r\n"/\\]/)
  })
})

describe('stored files', () => {
  it('reads a stored file back and reports a missing one as null', async () => {
    const stored = await storeDocument(Buffer.from('%PDF-1.7\n%%EOF'))
    const file = await readStoredFile(stored.storageKey)
    expect(file?.data.toString('latin1')).toBe('%PDF-1.7\n%%EOF')
    expect(file?.size).toBe(14)
    await deleteStoredFile(stored.storageKey)
    expect(await readStoredFile(stored.storageKey)).toBeNull()
    await expect(readStoredFile('../../etc/passwd')).rejects.toBeInstanceOf(UploadError)
  })
})

describe('upload limits', () => {
  afterEach(() => {
    delete process.env.UPLOAD_LIMIT_MB
  })
  it('refuses files above the configured limit with the limit in the message', async () => {
    process.env.UPLOAD_LIMIT_MB = '0.01' // about 10 KB
    const big = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(20_000, 0x20)])
    await expect(storeDocument(big)).rejects.toThrow('Documents must be 10 KB or smaller.')
    process.env.UPLOAD_LIMIT_MB = '0.5'
    const noisy = await sharp(Buffer.alloc(700 * 700 * 3, 7), { raw: { width: 700, height: 700, channels: 3 } }).png({ compressionLevel: 0 }).toBuffer()
    await expect(storeImage(noisy)).rejects.toThrow('Images must be 512 KB or smaller.')
  })
})

describe('database storage (MEDIA_STORAGE=database)', () => {
  beforeAll(() => {
    process.env.MEDIA_STORAGE = 'database'
  })
  afterAll(() => {
    delete process.env.MEDIA_STORAGE
  })
  it('keeps files in the database instead of the upload folder', async () => {
    const before = await readdir(dir)
    const stored = await storeImage(await png(32, 32))
    expect(dbFiles.has(stored.storageKey)).toBe(true)
    expect(await readdir(dir)).toEqual(before)
    const file = await readStoredFile(stored.storageKey)
    expect((await sharp(file!.data).metadata()).format).toBe('webp')
    await deleteStoredFile(stored.storageKey)
    expect(dbFiles.has(stored.storageKey)).toBe(false)
    expect(await readStoredFile(stored.storageKey)).toBeNull()
  })
})
