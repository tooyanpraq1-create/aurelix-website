import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleDetailView } from '@/components/site/article-detail'
import { pageTitle, resolveLocale } from '@/components/site/content-page'
import { getPublicArticle, getPublishedPage, getSettings } from '@/lib/data/public'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { buildMetadata } from '@/lib/seo'
import { seoDescription, seoTitle } from '@/lib/seo/effective'
import { pick } from '@/lib/utils'

export async function generateMetadata({ params }: PageProps<'/[locale]/news/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const [detail, settings] = await Promise.all([getPublicArticle(slug), getSettings()])
  if (!detail) notFound()
  const { article } = detail
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const src = { nameEn: article.titleEn, nameTh: article.titleTh, seoTitleEn: article.seoTitleEn, seoTitleTh: article.seoTitleTh, seoDescriptionEn: article.seoDescriptionEn, seoDescriptionTh: article.seoDescriptionTh, textEn: article.excerptEn, textTh: article.excerptTh }
  return buildMetadata({
    locale,
    path: `/news/${article.slug}`,
    title: seoTitle(locale, src, { en: settings.companyNameEn, th: settings.companyNameTh }),
    description: seoDescription(locale, src),
    companyName: company,
    image: detail.ogImage ?? detail.image ?? settings.defaultOgImage,
    noindex: article.noindex,
    type: 'article',
    publishedTime: article.publishedAt ? new Date(article.publishedAt).toISOString() : null,
    modifiedTime: new Date(article.updatedAt).toISOString(),
  })
}

export default async function ArticlePage({ params }: PageProps<'/[locale]/news/[slug]'>) {
  const locale = await resolveLocale(params)
  const { slug } = await params
  const [detail, page] = await Promise.all([getPublicArticle(slug), getPublishedPage('news')])
  if (!detail) notFound()
  return <ArticleDetailView detail={detail} locale={locale} newsTitle={page ? pageTitle(page, locale) : getDictionary(locale).news} />
}
