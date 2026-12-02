import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductEditor } from '@/components/admin/editors/product-editor'
import { AdminPageHeader, Notice, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { categoryOptions, editorMeta, productOptions } from '@/lib/data/admin'
import { loadProductForEditor } from '@/lib/data/admin-products'

export async function generateMetadata({ params }: PageProps<'/admin/products/[id]'>): Promise<Metadata> {
  const { id } = await params
  return { title: `Product #${id}` }
}

export default async function EditProductPage({ params, searchParams }: PageProps<'/admin/products/[id]'>) {
  await requirePageUser('content:manage')
  const { id: raw } = await params
  const sp = await searchParams
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const data = await loadProductForEditor(id)
  if (!data) notFound()
  const [categories, products, meta] = await Promise.all([categoryOptions(), productOptions(), editorMeta(data.product)])
  return (
    <>
      <AdminPageHeader
        eyebrow={data.product.sku}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {data.product.nameEn}
            <StatusBadge status={data.product.status} />
          </span>
        }
        back={{ href: '/admin/products', label: 'All products' }}
      />
      {sp.created ? (
        <div className="mb-5">
          <Notice tone="success">Product created. Continue editing, preview it, or publish it when it is ready.</Notice>
        </div>
      ) : null}
      <ProductEditor
        id={id}
        status={data.product.status}
        initial={data.value}
        categories={categories}
        products={products}
        media={data.media}
        meta={meta}
        liveHref={data.isLive ? `/en/products/${data.product.slug}` : null}
      />
    </>
  )
}
