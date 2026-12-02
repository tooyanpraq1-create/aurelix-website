import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/quality'>) {
  return cmsPageMetadata('quality', params)
}

export default async function Page({ params }: PageProps<'/[locale]/quality'>) {
  return <CmsPage pageKey="quality" locale={await resolveLocale(params)} />
}
