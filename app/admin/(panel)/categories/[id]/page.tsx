import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { count, eq } from 'drizzle-orm'
import { CategoryEditor } from '@/components/admin/editors/category-editor'
import { AdminPageHeader, Notice, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { editorMeta } from '@/lib/data/admin'
import { getMediaInfos } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { productCategories, products } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Edit category' }

export default async function EditCategoryPage({ params, searchParams }: PageProps<'/admin/categories/[id]'>) {
  await requirePageUser('content:manage')
  const id = Number((await params).id)
  const sp = await searchParams
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [c] = await db.select().from(productCategories).where(eq(productCategories.id, id)).limit(1)
  if (!c) notFound()
  const [[{ n }], mediaInfo, meta] = await Promise.all([db.select({ n: count() }).from(products).where(eq(products.categoryId, id)), getMediaInfos([c.imageMediaId]), editorMeta(c)])
  return (
    <>
      <AdminPageHeader
        eyebrow="Product category"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {c.nameEn}
            <StatusBadge status={c.status} />
          </span>
        }
        back={{ href: '/admin/categories', label: 'All categories' }}
        actions={
          <Link href={`/admin/products/new?category=${c.id}`} className="adm-btn adm-btn-secondary">
            Add product to this category
          </Link>
        }
      />
      {sp.created ? (
        <div className="mb-5">
          <Notice tone="success">Category created. Publish it to show it on the website.</Notice>
        </div>
      ) : null}
      <CategoryEditor
        id={c.id}
        status={c.status}
        initial={{
          slug: c.slug,
          nameEn: c.nameEn,
          nameTh: c.nameTh,
          descriptionEn: c.descriptionEn,
          descriptionTh: c.descriptionTh,
          imageMediaId: c.imageMediaId,
          seoTitleEn: c.seoTitleEn,
          seoTitleTh: c.seoTitleTh,
          seoDescriptionEn: c.seoDescriptionEn,
          seoDescriptionTh: c.seoDescriptionTh,
          noindex: c.noindex,
        }}
        media={mediaInfo}
        meta={meta}
        productCount={n}
      />
    </>
  )
}
