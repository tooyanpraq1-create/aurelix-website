import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveLocale } from '@/components/site/content-page'
import { ProductDetailView } from '@/components/site/product-detail'
import { getPublicProduct, getSettings } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { buildMetadata } from '@/lib/seo'
import { seoDescription, seoTitle } from '@/lib/seo/effective'
import { pick } from '@/lib/utils'

export async function generateMetadata({ params }: PageProps<'/[locale]/products/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const [detail, settings] = await Promise.all([getPublicProduct(slug), getSettings()])
  if (!detail) notFound()
  const { product } = detail
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const src = { nameEn: product.nameEn, nameTh: product.nameTh, qualifier: product.sku, seoTitleEn: product.seoTitleEn, seoTitleTh: product.seoTitleTh, seoDescriptionEn: product.seoDescriptionEn, seoDescriptionTh: product.seoDescriptionTh, textEn: product.summaryEn, textTh: product.summaryTh }
  return buildMetadata({
    locale,
    path: `/products/${product.slug}`,
    title: seoTitle(locale, src, { en: settings.companyNameEn, th: settings.companyNameTh }),
    description: seoDescription(locale, src),
    companyName: company,
    image: detail.ogImage ?? detail.images[0] ?? settings.defaultOgImage,
    noindex: product.noindex,
  })
}

export default async function ProductPage({ params }: PageProps<'/[locale]/products/[slug]'>) {
  const locale = await resolveLocale(params)
  const { slug } = await params
  const detail = await getPublicProduct(slug)
  if (!detail) notFound()
  return <ProductDetailView detail={detail} locale={locale} />
}
