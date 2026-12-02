import type { Metadata } from 'next'
import Link from 'next/link'
import { and, asc, count, desc, eq, ilike, isNull, or, type SQL } from 'drizzle-orm'
import { AdminPageHeader, EmptyState, MediaThumb, Notice, Pager, qs, StatusBadge } from '@/components/admin/ui'
import { PlusIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { productThumbs } from '@/lib/data/admin'
import { db } from '@/lib/db'
import { productCategories, products } from '@/lib/db/schema'
import { STATUSES } from '@/lib/validation'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Products' }

const PAGE_SIZE = 20
const SORTS = {
  updated: { label: 'Recently updated', order: [desc(products.updatedAt), desc(products.id)] },
  name: { label: 'Name A–Z', order: [asc(products.nameEn)] },
  sku: { label: 'SKU', order: [asc(products.sku)] },
} as const

export default async function ProductsPage({ searchParams }: PageProps<'/admin/products'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : ''
  const status = typeof sp.status === 'string' && (STATUSES as readonly string[]).includes(sp.status) ? (sp.status as (typeof STATUSES)[number]) : ''
  const category = typeof sp.category === 'string' && /^\d+$|^none$/.test(sp.category) ? sp.category : ''
  const sort = typeof sp.sort === 'string' && sp.sort in SORTS ? (sp.sort as keyof typeof SORTS) : 'updated'
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1))

  const conditions: SQL[] = []
  if (q) conditions.push(or(ilike(products.nameEn, `%${q}%`), ilike(products.nameTh, `%${q}%`), ilike(products.sku, `%${q}%`))!)
  if (status) conditions.push(eq(products.status, status))
  if (category === 'none') conditions.push(isNull(products.categoryId))
  else if (category) conditions.push(eq(products.categoryId, Number(category)))
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, [{ n: total }], categories] = await Promise.all([
    db
      .select({
        id: products.id,
        sku: products.sku,
        nameEn: products.nameEn,
        status: products.status,
        updatedAt: products.updatedAt,
        categoryName: productCategories.nameEn,
        categoryStatus: productCategories.status,
      })
      .from(products)
      .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
      .where(where)
      .orderBy(...SORTS[sort].order)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(products).where(where),
    db.select({ id: productCategories.id, name: productCategories.nameEn }).from(productCategories).orderBy(asc(productCategories.sort)),
  ])
  const thumbs = await productThumbs(rows.map((r) => r.id))
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const filtered = Boolean(q || status || category)

  return (
    <>
      <AdminPageHeader
        title="Products"
        description="The product catalogue. Only published products in published categories appear on the website."
        actions={
          <Link href="/admin/products/new" className="adm-btn adm-btn-primary">
            <PlusIcon size={16} /> New product
          </Link>
        }
      />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The product was deleted.</Notice>
        </div>
      ) : null}
      <form method="get" role="search" aria-label="Filter products" className="adm-card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end">
        <div>
          <label htmlFor="f-q" className="adm-label mb-1.5">
            Search
          </label>
          <input id="f-q" name="q" type="search" defaultValue={q} placeholder="Name or SKU" className="adm-input" />
        </div>
        <div>
          <label htmlFor="f-status" className="adm-label mb-1.5">
            Status
          </label>
          <select id="f-status" name="status" defaultValue={status} className="adm-input">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0]!.toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-cat" className="adm-label mb-1.5">
            Category
          </label>
          <select id="f-cat" name="category" defaultValue={category} className="adm-input">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="none">No category</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-sort" className="adm-label mb-1.5">
            Sort
          </label>
          <select id="f-sort" name="sort" defaultValue={sort} className="adm-input">
            {Object.entries(SORTS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="adm-btn adm-btn-dark">
            Apply
          </button>
          {filtered ? (
            <Link href="/admin/products" className="adm-btn adm-btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      <p className="mb-3 text-sm text-titanium-600" role="status">
        {total} product{total === 1 ? '' : 's'}
        {filtered ? ' match the filters' : ''}
      </p>
      {rows.length === 0 ? (
        <EmptyState
          title={filtered ? 'No products match these filters' : 'No products yet'}
          text={filtered ? 'Try a different search or reset the filters.' : 'Create the first product to start the catalogue.'}
          action={
            filtered ? (
              <Link href="/admin/products" className="adm-btn adm-btn-secondary">
                Reset filters
              </Link>
            ) : (
              <Link href="/admin/products/new" className="adm-btn adm-btn-primary">
                New product
              </Link>
            )
          }
        />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[44rem]">
            <caption className="sr-only">Products</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <MediaThumb url={thumbs.get(p.id) ?? null} size={44} />
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="adm-link font-semibold text-graphite-950">
                          {p.nameEn}
                        </Link>
                        <p className="font-mono text-[0.72rem] text-titanium-600">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {p.categoryName ?? <span className="text-titanium-600">—</span>}
                    {p.categoryStatus && p.categoryStatus !== 'published' ? <span className="ml-1 font-mono text-[0.6875rem] uppercase text-signal-amber">({p.categoryStatus})</span> : null}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{formatDateTime(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={pageCount} href={(p) => `/admin/products${qs({ q, status, category, sort: sort === 'updated' ? '' : sort, page: p })}`} />
    </>
  )
}

