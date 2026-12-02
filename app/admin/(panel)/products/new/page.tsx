import type { Metadata } from 'next'
import { ProductEditor } from '@/components/admin/editors/product-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { categoryOptions, productOptions } from '@/lib/data/admin'
import { EMPTY_PRODUCT } from '@/lib/data/admin-products'

export const metadata: Metadata = { title: 'New product' }

export default async function NewProductPage({ searchParams }: PageProps<'/admin/products/new'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const [categories, products] = await Promise.all([categoryOptions(), productOptions()])
  const preselected = typeof sp.category === 'string' ? Number(sp.category) : NaN
  const initial = { ...EMPTY_PRODUCT, categoryId: categories.some((c) => c.id === preselected) ? preselected : null }
  return (
    <>
      <AdminPageHeader title="New product" back={{ href: '/admin/products', label: 'All products' }} description="Fill in the basics and save as a draft. You can add images, specifications and documents before publishing." />
      <ProductEditor id={null} status={null} initial={initial} categories={categories} products={products} media={[]} meta={[]} liveHref={null} />
    </>
  )
}
