import type { Metadata } from 'next'
import { ArticleEditor, EMPTY_ARTICLE } from '@/components/admin/editors/article-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { articleCategoryOptions } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'New article' }

export default async function NewArticlePage() {
  await requirePageUser('content:manage')
  const categories = await articleCategoryOptions()
  return (
    <>
      <AdminPageHeader title="New article" back={{ href: '/admin/news', label: 'All articles' }} />
      <ArticleEditor id={null} status={null} initial={EMPTY_ARTICLE} categories={categories} media={[]} meta={[]} />
    </>
  )
}
