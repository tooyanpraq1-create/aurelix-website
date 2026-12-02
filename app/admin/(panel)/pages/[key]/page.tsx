import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { PageEditor } from '@/components/admin/editors/page-editor'
import { AdminPageHeader, Notice, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { categoryOptions, productOptions, projectOptions, userName } from '@/lib/data/admin'
import { getMediaInfos } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { pages, pageSections } from '@/lib/db/schema'
import { collectImageIds, normalizeContent } from '@/lib/sections'
import { formatDateTime } from '@/lib/utils'

export async function generateMetadata({ params }: PageProps<'/admin/pages/[key]'>): Promise<Metadata> {
  const { key } = await params
  return { title: key === 'home' ? 'Homepage' : `Page: ${key}` }
}

export default async function EditPagePage({ params, searchParams }: PageProps<'/admin/pages/[key]'>) {
  await requirePageUser('content:manage')
  const { key } = await params
  const sp = await searchParams
  if (!/^[a-z0-9-]{1,40}$/.test(key)) notFound()
  const [page] = await db.select().from(pages).where(eq(pages.key, key)).limit(1)
  if (!page) notFound()
  const rows = await db.select().from(pageSections).where(eq(pageSections.pageId, page.id)).orderBy(asc(pageSections.sort), asc(pageSections.id))
  const sections = rows.map((r) => ({ key: `s-${r.id}`, id: r.id, type: r.type, visible: r.visible, content: normalizeContent(r.type, r.content) }))
  const imageIds = sections.flatMap((s) => collectImageIds(s.type, s.content))
  const [products, categories, projects, mediaInfo, by] = await Promise.all([productOptions(), categoryOptions(), projectOptions(), getMediaInfos([...imageIds, page.ogImageId]), userName(page.updatedBy)])
  const isHome = key === 'home'
  return (
    <>
      <AdminPageHeader
        eyebrow={isHome ? 'Homepage' : `Page · ${page.path}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {page.titleEn}
            <StatusBadge status={page.status} />
          </span>
        }
        back={{ href: '/admin/pages', label: 'All pages' }}
        description={
          isHome
            ? 'Hero, buttons, featured categories, products and projects, latest news and the order and visibility of every homepage section.'
            : undefined
        }
      />
      {sp.discarded ? (
        <div className="mb-5">
          <Notice tone="success">Unpublished changes were discarded. The editor now matches the live page.</Notice>
        </div>
      ) : null}
      <PageEditor
        pageKey={key}
        path={page.path}
        status={page.status}
        hasUnpublishedChanges={page.hasUnpublishedChanges}
        hasSnapshot={Boolean(page.publishedSnapshot)}
        initialMeta={{
          titleEn: page.titleEn,
          titleTh: page.titleTh,
          descriptionEn: page.descriptionEn,
          descriptionTh: page.descriptionTh,
          ogImageId: page.ogImageId,
          seoTitleEn: page.seoTitleEn,
          seoTitleTh: page.seoTitleTh,
          seoDescriptionEn: page.seoDescriptionEn,
          seoDescriptionTh: page.seoDescriptionTh,
          noindex: page.noindex,
        }}
        initialSections={sections}
        options={{ products, categories, projects }}
        media={mediaInfo}
        meta={[
          { label: 'Last saved', value: formatDateTime(page.updatedAt) + (by ? ` · ${by}` : '') },
          { label: 'Last published', value: page.publishedAt ? formatDateTime(page.publishedAt) : 'Never' },
        ]}
      />
    </>
  )
}
