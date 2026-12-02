import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { pageTitle } from '@/components/site/content-page'
import { PreviewBanner } from '@/components/site/preview-banner'
import { ProjectDetailView } from '@/components/site/project-detail'
import { getPublishedPage, loadProjectDetail } from '@/lib/data/public'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { getDictionary } from '@/lib/i18n/dictionary'
import { otherLocale, PREVIEW_METADATA, requirePreviewAccess } from '@/lib/preview'

export const metadata = PREVIEW_METADATA

export default async function ProjectPreview({ params }: PageProps<'/[locale]/preview/project/[id]'>) {
  const { locale: raw, id: rawId } = await params
  const locale = await requirePreviewAccess(raw, `/preview/project/${rawId}`)
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1)
  if (!project) notFound()
  const [detail, page] = await Promise.all([loadProjectDetail(project), getPublishedPage('projects')])
  return (
    <>
      <PreviewBanner locale={locale} status={project.status} editHref={`/admin/projects/${id}`} switchHref={`/${otherLocale(locale)}/preview/project/${id}`} />
      <ProjectDetailView detail={detail} locale={locale} projectsTitle={page ? pageTitle(page, locale) : getDictionary(locale).projects} />
    </>
  )
}
