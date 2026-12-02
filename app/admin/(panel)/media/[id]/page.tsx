import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { MediaDelete, MediaMetaForm, MediaReplace } from '@/components/admin/editors/media-detail'
import { AdminPageHeader, Card, KeyValue } from '@/components/admin/ui'
import { ExternalIcon, FileIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { userName } from '@/lib/data/admin'
import { getMediaUsageMap } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { media } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'
import { formatBytes, formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Media file' }

export default async function MediaDetailPage({ params }: PageProps<'/admin/media/[id]'>) {
  await requirePageUser('media:manage')
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [m] = await db.select().from(media).where(eq(media.id, id)).limit(1)
  if (!m) notFound()
  const [usageMap, uploader] = await Promise.all([getMediaUsageMap(), userName(m.uploadedBy)])
  const usage = usageMap.get(id) ?? []
  const url = mediaUrl(m.storageKey)
  return (
    <>
      <AdminPageHeader eyebrow={m.kind === 'image' ? 'Image' : 'Document'} title={m.title || m.fileName} back={{ href: '/admin/media', label: 'Media library' }} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="adm-card p-3">
            {m.kind === 'image' ? (
              <div className="relative bg-titanium-100" style={{ aspectRatio: m.width && m.height ? `${m.width} / ${m.height}` : '4 / 3' }}>
                <Image src={url} alt={m.altEn} fill sizes="(min-width: 1280px) 55vw, 100vw" quality={80} className="object-contain" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 bg-titanium-100 py-16 text-titanium-600">
                <FileIcon size={56} />
                <a href={url} className="adm-link inline-flex items-center gap-1.5 text-sm font-semibold" target="_blank" rel="noopener">
                  Open document <ExternalIcon size={14} />
                </a>
              </div>
            )}
          </div>
          <Card title="Where this file is used" description={usage.length ? `${usage.length} place${usage.length === 1 ? '' : 's'}` : 'Not used anywhere yet.'} bodyClassName={usage.length ? 'p-0' : undefined}>
            {usage.length ? (
              <ul className="divide-y divide-titanium-100">
                {usage.map((u, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span>
                      <span className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-titanium-600">{u.type}</span>{' '}
                      <Link href={u.href} className="adm-link font-medium">
                        {u.label}
                      </Link>
                    </span>
                    <span className="text-[0.8rem] text-titanium-600">{u.detail}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-titanium-600">You can delete this file safely.</p>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Details">
            <MediaMetaForm id={m.id} kind={m.kind} initial={{ fileName: m.fileName, title: m.title, altEn: m.altEn, altTh: m.altTh }} />
          </Card>
          <Card title="File">
            <KeyValue
              items={[
                { label: 'Type', value: m.mimeType },
                { label: 'Size', value: formatBytes(m.sizeBytes) },
                ...(m.width ? [{ label: 'Dimensions', value: `${m.width} × ${m.height} px` }] : []),
                { label: 'Original name', value: <span className="break-all">{m.originalName}</span> },
                { label: 'Public URL', value: <span className="break-all font-mono text-[0.78rem]">{url}</span> },
                { label: 'Uploaded', value: `${formatDateTime(m.createdAt)}${uploader ? ` · ${uploader}` : ''}` },
                { label: 'Updated', value: formatDateTime(m.updatedAt) },
              ]}
            />
            <div className="mt-5 space-y-4 border-t border-titanium-200 pt-5">
              <MediaReplace id={m.id} kind={m.kind} />
              <MediaDelete id={m.id} usageCount={usage.length} />
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
