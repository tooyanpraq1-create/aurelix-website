import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { PreviewBanner } from '@/components/site/preview-banner'
import { ProductDetailView } from '@/components/site/product-detail'
import { loadProductDetail } from '@/lib/data/public'
import { db } from '@/lib/db'
import { productCategories, products } from '@/lib/db/schema'
import { otherLocale, PREVIEW_METADATA, requirePreviewAccess } from '@/lib/preview'

export const metadata = PREVIEW_METADATA

export default async function ProductPreview({ params }: PageProps<'/[locale]/preview/product/[id]'>) {
  const { locale: raw, id: rawId } = await params
  const locale = await requirePreviewAccess(raw, `/preview/product/${rawId}`)
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [row] = await db.select({ product: products, category: productCategories }).from(products).leftJoin(productCategories, eq(productCategories.id, products.categoryId)).where(eq(products.id, id)).limit(1)
  if (!row) notFound()
  const detail = await loadProductDetail(row.product, row.category)
  if (!detail) notFound()
  const hiddenByCategory = row.product.status === 'published' && row.category && row.category.status !== 'published'
  return (
    <>
      <PreviewBanner
        locale={locale}
        status={row.product.status}
        editHref={`/admin/products/${id}`}
        switchHref={`/${otherLocale(locale)}/preview/product/${id}`}
        note={hiddenByCategory ? (locale === 'th' ? 'หมวดหมู่ของสินค้านี้ยังไม่เผยแพร่ จึงยังไม่แสดงบนเว็บไซต์' : 'Its category is not published, so this product is not visible on the website yet.') : undefined}
      />
      <ProductDetailView detail={detail} locale={locale} preview />
    </>
  )
}
