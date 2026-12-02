import type { Metadata } from 'next'
import Link from 'next/link'
import { and, asc, count, desc, eq, ilike, isNull, or, type SQL } from 'drizzle-orm'
import { AdminPageHeader, EmptyState, MediaThumb, Notice, Pager, qs, StatusBadge } from '@/components/admin/ui'
import { PlusIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { articleCategories, articles, media } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'
import { formatDateTime } from '@/lib/utils'
import { STATUSES } from '@/lib/validation'

export const metadata: Metadata = { title: 'News' }
const PAGE_SIZE = 20

export default async function NewsAdminPage({ searchParams }: PageProps<'/admin/news'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : ''
  const status = typeof sp.status === 'string' && (STATUSES as readonly string[]).includes(sp.status) ? (sp.status as (typeof STATUSES)[number]) : ''
  const category = typeof sp.category === 'string' && /^\d+$|^none$/.test(sp.category) ? sp.category : ''
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1))
  const conds: SQL[] = []
  if (q) conds.push(or(ilike(articles.titleEn, `%${q}%`), ilike(articles.titleTh, `%${q}%`), ilike(articles.slug, `%${q}%`))!)
  if (status) conds.push(eq(articles.status, status))
  if (category === 'none') conds.push(isNull(articles.categoryId))
  else if (category) conds.push(eq(articles.categoryId, Number(category)))
  const where = conds.length ? and(...conds) : undefined
  const [rows, [{ n: total }], categories] = await Promise.all([
    db
      .select({ id: articles.id, title: articles.titleEn, slug: articles.slug, status: articles.status, publishedAt: articles.publishedAt, updatedAt: articles.updatedAt, category: articleCategories.nameEn, key: media.storageKey })
      .from(articles)
      .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
      .leftJoin(media, eq(media.id, articles.featuredImageId))
      .where(where)
      .orderBy(desc(articles.updatedAt), desc(articles.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(articles).where(where),
    db.select({ id: articleCategories.id, name: articleCategories.nameEn }).from(articleCategories).orderBy(asc(articleCategories.sort)),
  ])
  const filtered = Boolean(q || status || category)
  return (
    <>
      <AdminPageHeader
        title="News"
        description="Articles for the News section. Drafts can be previewed before publishing."
        actions={
          <>
            <Link href="/admin/news/categories" className="adm-btn adm-btn-secondary">
              News categories
            </Link>
            <Link href="/admin/news/new" className="adm-btn adm-btn-primary">
              <PlusIcon size={16} /> New article
            </Link>
          </>
        }
      />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The article was deleted.</Notice>
        </div>
      ) : null}
      <form method="get" role="search" aria-label="Filter articles" className="adm-card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto] lg:items-end">
        <div>
          <label htmlFor="n-q" className="adm-label mb-1.5">
            Search
          </label>
          <input id="n-q" name="q" type="search" defaultValue={q} placeholder="Title or slug" className="adm-input" />
        </div>
        <div>
          <label htmlFor="n-status" className="adm-label mb-1.5">
            Status
          </label>
          <select id="n-status" name="status" defaultValue={status} className="adm-input">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0]!.toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="n-cat" className="adm-label mb-1.5">
            Category
          </label>
          <select id="n-cat" name="category" defaultValue={category} className="adm-input">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="none">No category</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="adm-btn adm-btn-dark">
            Apply
          </button>
          {filtered ? (
            <Link href="/admin/news" className="adm-btn adm-btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>
      <p className="mb-3 text-sm text-titanium-600" role="status">
        {total} article{total === 1 ? '' : 's'}
      </p>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? 'No articles match these filters' : 'No articles yet'} action={<Link href="/admin/news/new" className="adm-btn adm-btn-primary">New article</Link>} />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[46rem]">
            <caption className="sr-only">News articles</caption>
            <thead>
              <tr>
                <th scope="col">Article</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Published</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <MediaThumb url={a.key ? mediaUrl(a.key) : null} size={44} />
                      <div className="min-w-0">
                        <Link href={`/admin/news/${a.id}`} className="adm-link font-semibold text-graphite-950">
                          {a.title}
                        </Link>
                        <p className="font-mono text-[0.7rem] text-titanium-600">/news/{a.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td>{a.category ?? <span className="text-titanium-600">—</span>}</td>
                  <td>
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{a.publishedAt ? formatDateTime(a.publishedAt) : '—'}</td>
                  <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{formatDateTime(a.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))} href={(p) => `/admin/news${qs({ q, status, category, page: p })}`} />
    </>
  )
}
