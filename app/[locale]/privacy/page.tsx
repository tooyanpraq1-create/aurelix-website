import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/privacy'>) {
  return cmsPageMetadata('privacy', params)
}

export default async function Page({ params }: PageProps<'/[locale]/privacy'>) {
  return <CmsPage pageKey="privacy" locale={await resolveLocale(params)} />
}
