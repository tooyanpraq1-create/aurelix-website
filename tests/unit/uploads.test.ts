import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { summarizeUploads, uploadFiles } from '@/components/admin/upload-files'
import { hashIp } from '@/lib/rate-limit'

const action = vi.hoisted(() => vi.fn())
vi.mock('@/lib/actions/admin/media', () => ({ uploadMediaAction: action }))
// hashIp lives next to the database rate limiter; no connection is needed for it.
vi.mock('@/lib/db', () => ({ db: {} }))

const MB = 1024 * 1024
const limits = { imageBytes: 4 * MB, documentBytes: 4 * MB }
const media = (id: number, fileName: string) => ({ id, kind: 'image' as const, url: `/media/${id}`, fileName, title: fileName, altEn: '', altTh: '', width: 1, height: 1, sizeBytes: 1, mimeType: 'image/webp' })
const file = (name: string, bytes: number, type = 'image/png') => new File([new Uint8Array(bytes)], name, { type })

describe('uploading several files', () => {
  beforeEach(() => {
    action.mockReset()
  })

  it('sends one file per request and reports them together', async () => {
    action.mockImplementation(async (fd: FormData) => {
      const f = fd.getAll('files')
      expect(f).toHaveLength(1)
      expect(fd.get('kind')).toBe('auto')
      return { ok: true, message: '1 file uploaded.', data: { items: [media(action.mock.calls.length, (f[0] as File).name)], failed: [] } }
    })
    const r = await uploadFiles([file('a.png', 10), file('b.png', 10)], 'auto', limits)
    expect(action).toHaveBeenCalledTimes(2)
    expect(r).toMatchObject({ ok: true, message: '2 files uploaded.' })
    expect(r.ok && r.data?.items.map((i) => i.fileName)).toEqual(['a.png', 'b.png'])
  })

  it('refuses files over the limit without sending them', async () => {
    action.mockResolvedValue({ ok: true, message: '1 file uploaded.', data: { items: [media(1, 'a.png')], failed: [] } })
    const r = await uploadFiles([file('a.png', 10), file('big.pdf', 5 * MB, 'application/pdf')], 'auto', limits)
    expect(action).toHaveBeenCalledTimes(1)
    expect(r).toMatchObject({ ok: true, message: '1 uploaded, 1 refused: big.pdf (Documents must be 4 MB or smaller.)' })
  })

  it('passes a single refusal through in the server wording', async () => {
    action.mockResolvedValue({ ok: false, code: 'INVALID', message: 'fake.png: The file is not a valid image.' })
    expect(await uploadFiles([file('fake.png', 10)], 'auto', limits)).toEqual({ ok: false, code: 'INVALID', message: 'fake.png: The file is not a valid image.' })
    expect(await uploadFiles([file('x.png', 5 * MB)], 'image', limits)).toEqual({ ok: false, code: 'INVALID', message: 'x.png: Images must be 4 MB or smaller.' })
  })

  it('stops when the session has ended and reports lost connections per file', async () => {
    action.mockResolvedValueOnce({ ok: false, code: 'UNAUTHENTICATED', message: 'Your session has ended.' })
    expect(await uploadFiles([file('a.png', 10), file('b.png', 10)], 'auto', limits)).toMatchObject({ ok: false, code: 'UNAUTHENTICATED' })
    expect(action).toHaveBeenCalledTimes(1)
    action.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await uploadFiles([file('c.png', 10)], 'auto', limits)).toMatchObject({ ok: false, message: 'c.png: The server could not be reached. Check your connection and try again.' })
  })

  it('limits a batch to ten files', async () => {
    const r = await uploadFiles(Array.from({ length: 11 }, (_, i) => file(`${i}.png`, 1)), 'auto', limits)
    expect(r).toMatchObject({ ok: false, message: 'Upload at most 10 files at a time.' })
    expect(action).not.toHaveBeenCalled()
  })

  it('words mixed results like the server', () => {
    expect(summarizeUploads([], [{ name: 'a', message: 'x' }, { name: 'b', message: 'y' }]).message).toBe('None of the files could be uploaded. a: x b: y')
  })
})

describe('IP address hashing', () => {
  const saved = { ...process.env }
  afterEach(() => {
    process.env = { ...saved }
  })

  it('uses IP_HASH_SECRET when it is set', () => {
    process.env.IP_HASH_SECRET = 'k'.repeat(64)
    expect(hashIp('203.0.113.9')).toBe(createHmac('sha256', 'k'.repeat(64)).update('203.0.113.9').digest('hex').slice(0, 32))
  })

  it('falls back to a key derived from the database URL, never to the plain address', () => {
    delete process.env.IP_HASH_SECRET
    process.env.DATABASE_URL = 'postgres://u:first-password@db.example.com/app'
    const a = hashIp('203.0.113.9')
    expect(a).toMatch(/^[0-9a-f]{32}$/)
    expect(a).not.toContain('203')
    expect(hashIp('203.0.113.9')).toBe(a)
    process.env.DATABASE_URL = 'postgres://u:second-password@db.example.com/app'
    expect(hashIp('203.0.113.9')).not.toBe(a)
  })
})
