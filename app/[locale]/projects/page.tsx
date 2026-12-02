import { notFound } from 'next/navigation'
import { ProjectCard } from '@/components/site/cards'
import { cmsPageMetadata, pageTitle, resolveLocale } from '@/components/site/content-page'
import { loadSectionMedia, PageSections, sectionsExcept, sectionsOfType } from '@/components/site/sections'
import { getPublishedPage, listPublicProjects } from '@/lib/data/public'
import { getDictionary } from '@/lib/i18n/dictionary'
import { localePath } from '@/lib/seo'

export function generateMetadata({ params }: PageProps<'/[locale]/projects'>) {
  return cmsPageMetadata('projects', params)
}

export default async function ProjectsPage({ params }: PageProps<'/[locale]/projects'>) {
  const locale = await resolveLocale(params)
  const [page, projects] = await Promise.all([getPublishedPage('projects'), listPublicProjects()])
  if (!page) notFound()
  const dict = getDictionary(locale)
  const media = await loadSectionMedia(page.sections)
  const sourcePath = localePath(locale, page.path)
  return (
    <>
      <PageSections sections={sectionsOfType(page.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} breadcrumbs={[{ label: pageTitle(page, locale) }]} />
      <section className="bg-white py-16 md:py-24" aria-label={pageTitle(page, locale)}>
        <div className="container-site">
          {projects.length ? (
            <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
              {projects.map((p) => (
                <li key={p.id}>
                  {/* The list follows the page title directly, so project names are the next heading level. */}
                  <ProjectCard project={p} locale={locale} dict={dict} large headingLevel="h2" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="border border-dashed border-titanium-300 px-6 py-16 text-center text-titanium-600">{dict.noProjects}</p>
          )}
        </div>
      </section>
      <PageSections sections={sectionsExcept(page.sections, ['pageHeader'])} locale={locale} media={media} sourcePath={sourcePath} />
    </>
  )
}
