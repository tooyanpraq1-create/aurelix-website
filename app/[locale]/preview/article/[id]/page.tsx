import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { pageTitle } from '@/components/site/content-page'
import { ArticleDetailView } from '@/components/site/article-detail'
import { PreviewBanner } from '@/components/site/preview-banner'
import { getPublishedPage, loadArticleDetail } from '@/lib/data/public'
import { db } from '@/lib/db'
import { articleCategories, articles } from '@/lib/db/schema'
import { getDictionary } from '@/lib/i18n/dictionary'
import { otherLocale, PREVIEW_METADATA, requirePreviewAccess } from '@/lib/preview'

export const metadata = PREVIEW_METADATA

export default async function ArticlePreview({ params }: PageProps<'/[locale]/preview/article/[id]'>) {
  const { locale: raw, id: rawId } = await params
  const locale = await requirePreviewAccess(raw, `/preview/article/${rawId}`)
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [row] = await db.select({ article: articles, category: articleCategories }).from(articles).leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId)).where(eq(articles.id, id)).limit(1)
  if (!row) notFound()
  const [detail, newsPage] = await Promise.all([loadArticleDetail(row.article, row.category), getPublishedPage('news')])
  return (
    <>
      <PreviewBanner locale={locale} status={row.article.status} editHref={`/admin/news/${id}`} switchHref={`/${otherLocale(locale)}/preview/article/${id}`} />
      <ArticleDetailView detail={detail} locale={locale} newsTitle={newsPage ? pageTitle(newsPage, locale) : getDictionary(locale).news} preview />
    </>
  )
}
