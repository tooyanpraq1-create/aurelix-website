import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { Breadcrumbs, type Crumb } from '@/components/site/breadcrumbs'
import { pageTitle } from '@/components/site/content-page'
import { PreviewBanner } from '@/components/site/preview-banner'
import { PageSections } from '@/components/site/sections'
import { buildPageSnapshot } from '@/lib/data/page-snapshot'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { getDictionary } from '@/lib/i18n/dictionary'
import { otherLocale, PREVIEW_METADATA, requirePreviewAccess } from '@/lib/preview'
import { localePath } from '@/lib/seo'

export const metadata = PREVIEW_METADATA

/** Renders the editor's saved working copy of a page (not the published snapshot). */
export default async function PagePreview({ params }: PageProps<'/[locale]/preview/page/[key]'>) {
  const { locale: raw, key } = await params
  const locale = await requirePreviewAccess(raw, `/preview/page/${key}`)
  if (!/^[a-z0-9-]{1,40}$/.test(key)) notFound()
  const [page] = await db.select({ id: pages.id, path: pages.path, status: pages.status }).from(pages).where(eq(pages.key, key)).limit(1)
  if (!page) notFound()
  const snapshot = await buildPageSnapshot(page.id)
  const sections = snapshot.sections.filter((s) => s.visible)
  const dict = getDictionary(locale)
  const isHome = page.path === '/'
  const crumbs: Crumb[] | undefined = isHome ? undefined : [{ label: pageTitle(snapshot, locale) }]
  const first = sections[0]?.type
  const headerHandlesCrumbs = first === 'pageHeader' || first === 'hero'
  return (
    <>
      <PreviewBanner locale={locale} status={page.status} editHref={`/admin/pages/${key}`} switchHref={`/${otherLocale(locale)}/preview/page/${key}`} />
      {crumbs && !headerHandlesCrumbs ? (
        <div className="container-site pt-8">
          <Breadcrumbs items={crumbs} locale={locale} label={dict.breadcrumb} homeLabel={dict.home} />
        </div>
      ) : null}
      <PageSections sections={sections} locale={locale} breadcrumbs={headerHandlesCrumbs ? crumbs : undefined} sourcePath={localePath(locale, page.path)} />
    </>
  )
}
