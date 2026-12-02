import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/industries'>) {
  return cmsPageMetadata('industries', params)
}

export default async function Page({ params }: PageProps<'/[locale]/industries'>) {
  return <CmsPage pageKey="industries" locale={await resolveLocale(params)} />
}
