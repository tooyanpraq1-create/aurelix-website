import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { ArticleEditor } from '@/components/admin/editors/article-editor'
import { AdminPageHeader, Notice, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { articleCategoryOptions, editorMeta } from '@/lib/data/admin'
import { getMediaInfos } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { articles } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Edit article' }

export default async function EditArticlePage({ params, searchParams }: PageProps<'/admin/news/[id]'>) {
  await requirePageUser('content:manage')
  const id = Number((await params).id)
  const sp = await searchParams
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [a] = await db.select().from(articles).where(eq(articles.id, id)).limit(1)
  if (!a) notFound()
  const [categories, mediaInfo, meta] = await Promise.all([articleCategoryOptions(), getMediaInfos([a.featuredImageId, a.ogImageId]), editorMeta({ ...a, publishedAt: null })])
  return (
    <>
      <AdminPageHeader
        eyebrow="News article"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {a.titleEn}
            <StatusBadge status={a.status} />
          </span>
        }
        back={{ href: '/admin/news', label: 'All articles' }}
      />
      {sp.created ? (
        <div className="mb-5">
          <Notice tone="success">Article created as a draft. Preview it, then publish when it is ready.</Notice>
        </div>
      ) : null}
      <ArticleEditor
        id={a.id}
        status={a.status}
        initial={{
          slug: a.slug,
          categoryId: a.categoryId,
          titleEn: a.titleEn,
          titleTh: a.titleTh,
          excerptEn: a.excerptEn,
          excerptTh: a.excerptTh,
          bodyEn: a.bodyEn,
          bodyTh: a.bodyTh,
          featuredImageId: a.featuredImageId,
          ogImageId: a.ogImageId,
          publishedAt: a.publishedAt ? a.publishedAt.toISOString() : '',
          seoTitleEn: a.seoTitleEn,
          seoTitleTh: a.seoTitleTh,
          seoDescriptionEn: a.seoDescriptionEn,
          seoDescriptionTh: a.seoDescriptionTh,
          noindex: a.noindex,
        }}
        categories={categories}
        media={mediaInfo}
        meta={meta}
      />
    </>
  )
}
