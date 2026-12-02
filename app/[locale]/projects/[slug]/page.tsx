import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pageTitle, resolveLocale } from '@/components/site/content-page'
import { ProjectDetailView } from '@/components/site/project-detail'
import { getPublicProject, getPublishedPage, getSettings } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { buildMetadata } from '@/lib/seo'
import { seoDescription, seoTitle } from '@/lib/seo/effective'
import { pick } from '@/lib/utils'

export async function generateMetadata({ params }: PageProps<'/[locale]/projects/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const [detail, settings] = await Promise.all([getPublicProject(slug), getSettings()])
  if (!detail) notFound()
  const { project } = detail
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const src = { nameEn: project.titleEn, nameTh: project.titleTh, seoTitleEn: project.seoTitleEn, seoTitleTh: project.seoTitleTh, seoDescriptionEn: project.seoDescriptionEn, seoDescriptionTh: project.seoDescriptionTh, textEn: project.summaryEn, textTh: project.summaryTh }
  return buildMetadata({
    locale,
    path: `/projects/${project.slug}`,
    title: seoTitle(locale, src, { en: settings.companyNameEn, th: settings.companyNameTh }),
    description: seoDescription(locale, src),
    companyName: company,
    image: detail.cover ?? settings.defaultOgImage,
    noindex: project.noindex,
  })
}

export default async function ProjectPage({ params }: PageProps<'/[locale]/projects/[slug]'>) {
  const locale = await resolveLocale(params)
  const { slug } = await params
  const [detail, page] = await Promise.all([getPublicProject(slug), getPublishedPage('projects')])
  if (!detail) notFound()
  return <ProjectDetailView detail={detail} locale={locale} projectsTitle={page ? pageTitle(page, locale) : getDictionary(locale).projects} />
}
