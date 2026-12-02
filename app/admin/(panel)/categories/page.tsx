import type { Metadata } from 'next'
import Link from 'next/link'
import { asc, count, eq } from 'drizzle-orm'
import { ReorderButtons } from '@/components/admin/reorder-buttons'
import { AdminPageHeader, EmptyState, MediaThumb, Notice, StatusBadge } from '@/components/admin/ui'
import { PlusIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { media, productCategories, products } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'

export const metadata: Metadata = { title: 'Categories' }

export default async function CategoriesPage({ searchParams }: PageProps<'/admin/categories'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const [rows, counts] = await Promise.all([
    db
      .select({ id: productCategories.id, nameEn: productCategories.nameEn, nameTh: productCategories.nameTh, slug: productCategories.slug, status: productCategories.status, key: media.storageKey })
      .from(productCategories)
      .leftJoin(media, eq(media.id, productCategories.imageMediaId))
      .orderBy(asc(productCategories.sort), asc(productCategories.id)),
    db.select({ categoryId: products.categoryId, status: products.status, n: count() }).from(products).groupBy(products.categoryId, products.status),
  ])
  const total = new Map<number, number>()
  const published = new Map<number, number>()
  for (const c of counts) {
    if (!c.categoryId) continue
    total.set(c.categoryId, (total.get(c.categoryId) ?? 0) + c.n)
    if (c.status === 'published') published.set(c.categoryId, c.n)
  }
  return (
    <>
      <AdminPageHeader
        title="Product categories"
        description="The order here is the order on the website (product menu, catalogue tabs and category tiles)."
        actions={
          <Link href="/admin/categories/new" className="adm-btn adm-btn-primary">
            <PlusIcon size={16} /> New category
          </Link>
        }
      />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The category was deleted.</Notice>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="No categories yet" text="Create a category, then assign products to it." />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[40rem]">
            <caption className="sr-only">Product categories in website order</caption>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Category</th>
                <th scope="col">Products</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <tr key={c.id}>
                  <td className="w-28">
                    <ReorderButtons kind="category" id={c.id} label={c.nameEn} first={i === 0} last={i === rows.length - 1} />
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <MediaThumb url={c.key ? mediaUrl(c.key) : null} size={44} />
                      <div>
                        <Link href={`/admin/categories/${c.id}`} className="adm-link font-semibold text-graphite-950">
                          {c.nameEn}
                        </Link>
                        <p className="text-[0.8rem] text-titanium-600" lang="th">
                          {c.nameTh}
                        </p>
                        <p className="font-mono text-[0.7rem] text-titanium-600">/products/category/{c.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Link href={`/admin/products?category=${c.id}`} className="adm-link">
                      {total.get(c.id) ?? 0} total
                    </Link>
                    <span className="text-titanium-600"> · {published.get(c.id) ?? 0} published</span>
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
