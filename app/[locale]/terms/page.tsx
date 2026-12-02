import { CmsPage, cmsPageMetadata, resolveLocale } from '@/components/site/content-page'

export function generateMetadata({ params }: PageProps<'/[locale]/terms'>) {
  return cmsPageMetadata('terms', params)
}

export default async function Page({ params }: PageProps<'/[locale]/terms'>) {
  return <CmsPage pageKey="terms" locale={await resolveLocale(params)} />
}
