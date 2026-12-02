import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/manufacturing'>) {
  return cmsPageMetadata('manufacturing', params)
}

export default async function Page({ params }: PageProps<'/[locale]/manufacturing'>) {
  return <CmsPage pageKey="manufacturing" locale={await resolveLocale(params)} />
}
