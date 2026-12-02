import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/contact'>) {
  return cmsPageMetadata('contact', params)
}

export default async function Page({ params }: PageProps<'/[locale]/contact'>) {
  return <CmsPage pageKey="contact" locale={await resolveLocale(params)} />
}
