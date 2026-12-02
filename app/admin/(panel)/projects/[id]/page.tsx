import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { ProjectEditor } from '@/components/admin/editors/project-editor'
import { AdminPageHeader, Notice, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { editorMeta } from '@/lib/data/admin'
import { getMediaInfos } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { projectImages, projects } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Edit project' }

export default async function EditProjectPage({ params, searchParams }: PageProps<'/admin/projects/[id]'>) {
  await requirePageUser('content:manage')
  const id = Number((await params).id)
  const sp = await searchParams
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [p] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
  if (!p) notFound()
  const gallery = await db.select({ mediaId: projectImages.mediaId }).from(projectImages).where(eq(projectImages.projectId, id)).orderBy(asc(projectImages.sort))
  const [mediaInfo, meta] = await Promise.all([getMediaInfos([p.coverImageId, ...gallery.map((g) => g.mediaId)]), editorMeta(p)])
  return (
    <>
      <AdminPageHeader
        eyebrow="Project"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {p.titleEn}
            <StatusBadge status={p.status} />
          </span>
        }
        back={{ href: '/admin/projects', label: 'All projects' }}
      />
      {sp.created ? (
        <div className="mb-5">
          <Notice tone="success">Project created as a draft.</Notice>
        </div>
      ) : null}
      <ProjectEditor
        id={p.id}
        status={p.status}
        initial={{
          slug: p.slug,
          titleEn: p.titleEn,
          titleTh: p.titleTh,
          industryEn: p.industryEn,
          industryTh: p.industryTh,
          locationEn: p.locationEn,
          locationTh: p.locationTh,
          year: p.year ? String(p.year) : '',
          summaryEn: p.summaryEn,
          summaryTh: p.summaryTh,
          challengeEn: p.challengeEn,
          challengeTh: p.challengeTh,
          solutionEn: p.solutionEn,
          solutionTh: p.solutionTh,
          outcomeEn: p.outcomeEn,
          outcomeTh: p.outcomeTh,
          coverImageId: p.coverImageId,
          galleryIds: gallery.map((g) => g.mediaId),
          seoTitleEn: p.seoTitleEn,
          seoTitleTh: p.seoTitleTh,
          seoDescriptionEn: p.seoDescriptionEn,
          seoDescriptionTh: p.seoDescriptionTh,
          noindex: p.noindex,
        }}
        media={mediaInfo}
        meta={meta}
      />
    </>
  )
}
