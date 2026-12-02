import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { productCategories, productDocuments, productImages, productRelations, products, productSpecs } from '@/lib/db/schema'
import type { ProductFormValue } from '@/components/admin/editors/product-editor'
import { getMediaInfos } from './admin-media'

export const EMPTY_PRODUCT: ProductFormValue = {
  sku: '',
  slug: '',
  categoryId: null,
  nameEn: '',
  nameTh: '',
  summaryEn: '',
  summaryTh: '',
  descriptionEn: '',
  descriptionTh: '',
  applicationsEn: '',
  applicationsTh: '',
  ogImageId: null,
  imageIds: [],
  specs: [],
  documents: [],
  relatedIds: [],
  seoTitleEn: '',
  seoTitleTh: '',
  seoDescriptionEn: '',
  seoDescriptionTh: '',
  noindex: false,
}

export async function loadProductForEditor(id: number) {
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1)
  if (!product) return null
  const [images, specs, documents, related, category] = await Promise.all([
    db.select({ mediaId: productImages.mediaId }).from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.sort)),
    db.select().from(productSpecs).where(eq(productSpecs.productId, id)).orderBy(asc(productSpecs.sort), asc(productSpecs.id)),
    db.select().from(productDocuments).where(eq(productDocuments.productId, id)).orderBy(asc(productDocuments.sort), asc(productDocuments.id)),
    db.select({ id: productRelations.relatedProductId }).from(productRelations).where(eq(productRelations.productId, id)).orderBy(asc(productRelations.sort)),
    product.categoryId ? db.select({ slug: productCategories.slug, status: productCategories.status }).from(productCategories).where(eq(productCategories.id, product.categoryId)).limit(1) : Promise.resolve([]),
  ])
  const value: ProductFormValue = {
    sku: product.sku,
    slug: product.slug,
    categoryId: product.categoryId,
    nameEn: product.nameEn,
    nameTh: product.nameTh,
    summaryEn: product.summaryEn,
    summaryTh: product.summaryTh,
    descriptionEn: product.descriptionEn,
    descriptionTh: product.descriptionTh,
    applicationsEn: product.applicationsEn,
    applicationsTh: product.applicationsTh,
    ogImageId: product.ogImageId,
    imageIds: images.map((i) => i.mediaId),
    specs: specs.map((s) => ({ key: `spec-${s.id}`, labelEn: s.labelEn, labelTh: s.labelTh, valueEn: s.valueEn, valueTh: s.valueTh })),
    documents: documents.map((d) => ({ key: `doc-${d.id}`, mediaId: d.mediaId, titleEn: d.titleEn, titleTh: d.titleTh })),
    relatedIds: related.map((r) => r.id),
    seoTitleEn: product.seoTitleEn,
    seoTitleTh: product.seoTitleTh,
    seoDescriptionEn: product.seoDescriptionEn,
    seoDescriptionTh: product.seoDescriptionTh,
    noindex: product.noindex,
  }
  const mediaInfo = await getMediaInfos([...value.imageIds, ...value.documents.map((d) => d.mediaId), value.ogImageId])
  const isLive = product.status === 'published' && (!product.categoryId || category[0]?.status === 'published')
  return { product, value, media: mediaInfo, isLive }
}
