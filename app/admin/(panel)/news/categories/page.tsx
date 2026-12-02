import type { Metadata } from 'next'
import { asc, count } from 'drizzle-orm'
import { ArticleCategoryManager } from '@/components/admin/editors/article-categories'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { articleCategories, articles } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'News categories' }

export default async function NewsCategoriesPage() {
  await requirePageUser('content:manage')
  const [rows, counts] = await Promise.all([
    db.select().from(articleCategories).orderBy(asc(articleCategories.sort), asc(articleCategories.id)),
    db.select({ categoryId: articles.categoryId, n: count() }).from(articles).groupBy(articles.categoryId),
  ])
  const countBy = new Map(counts.map((c) => [c.categoryId, c.n]))
  return (
    <>
      <AdminPageHeader
        title="News categories"
        back={{ href: '/admin/news', label: 'All articles' }}
        description="Used to filter the News page. Categories without published articles are not shown as filters on the website."
      />
      <ArticleCategoryManager rows={rows.map((r) => ({ id: r.id, slug: r.slug, nameEn: r.nameEn, nameTh: r.nameTh, count: countBy.get(r.id) ?? 0 }))} />
    </>
  )
}
