import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { and, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { MediaUpload } from '@/components/admin/editors/media-upload'
import { AdminPageHeader, EmptyState, Notice, Pager, qs } from '@/components/admin/ui'
import { FileIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { getMediaUsageMap } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'
import { formatBytes } from '@/lib/utils'

export const metadata: Metadata = { title: 'Media library' }
const PAGE_SIZE = 30

export default async function MediaLibraryPage({ searchParams }: PageProps<'/admin/media'>) {
  await requirePageUser('media:manage')
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : ''
  const kind = sp.kind === 'image' || sp.kind === 'document' ? sp.kind : ''
  const usage = sp.usage === 'unused' || sp.usage === 'missing-alt' ? sp.usage : ''
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1))
  const conds: SQL[] = []
  if (q) conds.push(or(ilike(media.fileName, `%${q}%`), ilike(media.title, `%${q}%`), ilike(media.altEn, `%${q}%`), ilike(media.altTh, `%${q}%`))!)
  if (kind) conds.push(eq(media.kind, kind))
  if (usage === 'missing-alt') conds.push(and(eq(media.kind, 'image'), eq(media.altEn, ''))!)
  const where = conds.length ? and(...conds) : undefined
  const usageMap = await getMediaUsageMap()

  let rows: (typeof media.$inferSelect)[]
  let total: number
  if (usage === 'unused') {
    // Usage is computed across content tables, so this filter is applied in memory (libraries stay small).
    const all = await db.select().from(media).where(where).orderBy(desc(media.createdAt), desc(media.id))
    const unused = all.filter((m) => !usageMap.has(m.id))
    total = unused.length
    rows = unused.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  } else {
    ;[rows, [{ n: total }]] = await Promise.all([
      db.select().from(media).where(where).orderBy(desc(media.createdAt), desc(media.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
      db.select({ n: count() }).from(media).where(where),
    ])
  }
  const filtered = Boolean(q || kind || usage)
  return (
    <>
      <AdminPageHeader title="Media library" description="Images and documents used across the website. Files that are in use cannot be deleted; replace them instead." />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The file was deleted.</Notice>
        </div>
      ) : null}
      <div className="mb-5">
        <MediaUpload />
      </div>
      <form method="get" role="search" aria-label="Filter media" className="adm-card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto] lg:items-end">
        <div>
          <label htmlFor="m-q" className="adm-label mb-1.5">
            Search
          </label>
          <input id="m-q" name="q" type="search" defaultValue={q} placeholder="File name, title or alt text" className="adm-input" />
        </div>
        <div>
          <label htmlFor="m-kind" className="adm-label mb-1.5">
            Type
          </label>
          <select id="m-kind" name="kind" defaultValue={kind} className="adm-input">
            <option value="">Images and documents</option>
            <option value="image">Images</option>
            <option value="document">Documents</option>
          </select>
        </div>
        <div>
          <label htmlFor="m-usage" className="adm-label mb-1.5">
            Show
          </label>
          <select id="m-usage" name="usage" defaultValue={usage} className="adm-input">
            <option value="">All files</option>
            <option value="unused">Not used anywhere</option>
            <option value="missing-alt">Images without alt text</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="adm-btn adm-btn-dark">
            Apply
          </button>
          {filtered ? (
            <Link href="/admin/media" className="adm-btn adm-btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>
      <p className="mb-3 text-sm text-titanium-600" role="status">
        {total} file{total === 1 ? '' : 's'}
      </p>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? 'No files match these filters' : 'The library is empty'} text={filtered ? undefined : 'Upload images and documents with the button above.'} />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {rows.map((m) => {
            const uses = usageMap.get(m.id)?.length ?? 0
            return (
              <li key={m.id}>
                <Link href={`/admin/media/${m.id}`} className="adm-card group block h-full transition-colors hover:border-graphite-600">
                  <span className="relative block aspect-[4/3] bg-titanium-100">
                    {m.kind === 'image' ? (
                      <Image src={mediaUrl(m.storageKey)} alt="" fill sizes="(min-width: 1536px) 16vw, (min-width: 1024px) 25vw, 50vw" quality={70} className="object-cover" />
                    ) : (
                      <span className="flex h-full flex-col items-center justify-center gap-2 text-titanium-600">
                        <FileIcon size={40} />
                        <span className="font-mono text-[0.7rem] uppercase">{m.storageKey.split('.').pop()}</span>
                      </span>
                    )}
                  </span>
                  <span className="block p-3">
                    <span className="block truncate text-sm font-semibold text-graphite-950 group-hover:underline">{m.title || m.fileName}</span>
                    <span className="block truncate font-mono text-[0.7rem] text-titanium-600">
                      {m.width ? `${m.width}×${m.height} · ` : ''}
                      {formatBytes(m.sizeBytes)}
                    </span>
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className={`font-mono text-[0.6875rem] uppercase tracking-[0.06em] ${uses ? 'text-signal-green' : 'text-titanium-600'}`}>{uses ? `Used in ${uses}` : 'Unused'}</span>
                      {m.kind === 'image' && !m.altEn ? <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-signal-amber">· No alt text</span> : null}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <Pager page={page} pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))} href={(p) => `/admin/media${qs({ q, kind, usage, page: p })}`} />
    </>
  )
}
