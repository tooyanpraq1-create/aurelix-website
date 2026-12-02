import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/about'>) {
  return cmsPageMetadata('about', params)
}

export default async function Page({ params }: PageProps<'/[locale]/about'>) {
  return <CmsPage pageKey="about" locale={await resolveLocale(params)} />
}
