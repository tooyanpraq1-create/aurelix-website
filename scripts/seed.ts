/**
 * Loads the demonstration content for the fictional company AURELIX Industrial Systems:
 * media, site settings, navigation, pages + sections, categories, products, news and projects.
 *
 * Usage:
 *   npm run db:seed            # refuses to run when content already exists
 *   npm run db:seed -- --force # deletes existing CONTENT and MEDIA first (keeps users and inquiries)
 *
 * Every record is validated with the same Zod schemas the admin uses, so seed data
 * cannot contain anything an editor could not have entered.
 */
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { closeDb, db } from '@/lib/db'
import * as t from '@/lib/db/schema'
import { buildPageSnapshot } from '@/lib/data/page-snapshot'
import { buildSectionSchema, getSectionDef } from '@/lib/sections'
import { deleteStoredFile, storeDocument, storeImage } from '@/lib/storage'
import {
  articleCategorySchema,
  articleSchema,
  categorySchema,
  navItemSchema,
  pageMetaSchema,
  productSchema,
  projectSchema,
  settingsSchema,
} from '@/lib/validation'
import { simplePdf } from './lib/pdf'
import { clearRouteCache } from './lib/route-cache'
import { CATEGORIES, PRODUCTS, type SeedProduct } from './seed-content/catalog'
import { IMAGES } from './seed-content/media'
import { ARTICLE_CATEGORIES, ARTICLES } from './seed-content/news'
import { buildPages } from './seed-content/pages'
import { PROJECTS } from './seed-content/projects'
import { FOOTER_NAV, HEADER_NAV, SETTINGS, type SeedNav } from './seed-content/site'

const ASSET_DIR = path.join(process.cwd(), 'scripts/seed-assets/images')
const EMPTY_SEO = { seoTitleEn: '', seoTitleTh: '', seoDescriptionEn: '', seoDescriptionTh: '', noindex: false }
/** Products kept as drafts so the dashboard and the publishing workflow have something to show. */
const DRAFT_SKUS = new Set(['AX-SK-2011'])

function log(msg: string) {
  console.log(`  ${msg}`)
}

async function hasContent() {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(t.pages)
  const [m] = await db.select({ n: sql<number>`count(*)::int` }).from(t.media)
  return row.n > 0 || m.n > 0
}

/** Removes content and media (rows + stored files). Users, sessions and inquiries are kept. */
async function wipeContent() {
  const files = await db.select({ key: t.media.storageKey }).from(t.media)
  await db.transaction(async (tx) => {
    await tx.update(t.inquiries).set({ productId: null })
    for (const table of [
      t.navigationItems,
      t.pageSections,
      t.pages,
      t.productRelations,
      t.productSpecs,
      t.productDocuments,
      t.productImages,
      t.products,
      t.productCategories,
      t.projectImages,
      t.projects,
      t.articles,
      t.articleCategories,
      t.siteSettings,
      t.media,
    ]) {
      await tx.delete(table)
    }
  })
  for (const f of files) await deleteStoredFile(f.key)
  log(`removed existing content and ${files.length} media files`)
}

async function seedMedia() {
  const ids = new Map<string, number>()
  for (const img of IMAGES) {
    const file = path.join(ASSET_DIR, `${img.name}.webp`)
    let buffer: Buffer
    try {
      buffer = await readFile(file)
    } catch {
      throw new Error(`Seed image missing: ${file}. Restore scripts/seed-assets/images from the source archive.`)
    }
    const stored = await storeImage(buffer)
    const [row] = await db
      .insert(t.media)
      .values({
        kind: 'image',
        storageKey: stored.storageKey,
        fileName: `${img.name}.webp`,
        originalName: `${img.name}.webp`,
        title: img.title,
        altEn: img.altEn,
        altTh: img.altTh,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        width: stored.width,
        height: stored.height,
      })
      .returning({ id: t.media.id })
    ids.set(img.name, row.id)
  }
  log(`${ids.size} images`)
  return ids
}

function pdfText(s: string) {
  return s.replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/Ω/g, 'Ohm').replace(/⁶/g, '^6').replace(/⁹/g, '^9')
}

async function seedDatasheet(p: SeedProduct) {
  const lines = [
    { text: 'AURELIX INDUSTRIAL SYSTEMS', size: 9, bold: true, gap: 40 },
    { text: pdfText(p.nameEn), size: 20, bold: true, gap: 34 },
    { text: `Product datasheet  |  SKU ${p.sku}`, size: 11, gap: 20 },
    { text: pdfText(p.summaryEn), size: 10.5, gap: 26 },
    { text: 'Technical data', size: 13, bold: true, gap: 34 },
    ...p.specs.map(([label, , value]) => ({ text: pdfText(`${label}:  ${value}`), size: 10.5, gap: 18 })),
    { text: 'Applications', size: 13, bold: true, gap: 34 },
    ...p.applicationsEn.map((a) => ({ text: pdfText(`-  ${a}`), size: 10.5, gap: 18 })),
    { text: 'Specifications are illustrative sample data for a fictional company.', size: 9, gap: 34 },
  ]
  const stored = await storeDocument(simplePdf(lines))
  const fileName = `${p.sku.toLowerCase()}-datasheet.pdf`
  const [row] = await db
    .insert(t.media)
    .values({
      kind: 'document',
      storageKey: stored.storageKey,
      fileName,
      originalName: fileName,
      title: `${p.nameEn} datasheet (demonstration)`,
      altEn: '',
      altTh: '',
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
    })
    .returning({ id: t.media.id })
  return row.id
}

async function seedSettings(img: (n: string) => number) {
  const values = settingsSchema.parse({ ...SETTINGS, logoMediaId: null, defaultOgImageId: img('s-hero-hall'), footerImageId: null })
  await db.insert(t.siteSettings).values({ id: 1, ...values })
  log('site settings')
}

async function seedCategories(img: (n: string) => number) {
  const ids = new Map<string, number>()
  for (const [i, c] of CATEGORIES.entries()) {
    const v = categorySchema.parse({ ...c, imageMediaId: img(c.image), status: 'published', ...EMPTY_SEO })
    const [row] = await db
      .insert(t.productCategories)
      .values({ ...v, sort: i })
      .returning({ id: t.productCategories.id })
    ids.set(c.slug, row.id)
  }
  log(`${ids.size} product categories`)
  return ids
}

async function seedProducts(img: (n: string) => number, catIds: Map<string, number>) {
  const ids = new Map<string, number>()
  const base = Date.parse('2026-01-12T09:00:00+07:00')
  for (const [i, p] of PRODUCTS.entries()) {
    const categoryId = catIds.get(p.category)
    if (!categoryId) throw new Error(`Unknown category ${p.category} for ${p.sku}`)
    const category = CATEGORIES.find((c) => c.slug === p.category)!
    const documents = p.datasheet ? [{ mediaId: await seedDatasheet(p), titleEn: 'Product datasheet (PDF)', titleTh: 'เอกสารข้อมูลสินค้า (PDF)' }] : []
    const status = DRAFT_SKUS.has(p.sku) ? 'draft' : 'published'
    const input = productSchema.parse({
      sku: p.sku,
      slug: p.slug,
      categoryId,
      nameEn: p.nameEn,
      nameTh: p.nameTh,
      summaryEn: p.summaryEn,
      summaryTh: p.summaryTh,
      descriptionEn: p.descriptionEn,
      descriptionTh: p.descriptionTh,
      applicationsEn: p.applicationsEn.join('\n'),
      applicationsTh: p.applicationsTh.join('\n'),
      status,
      ogImageId: null,
      imageIds: [img(p.image), img(category.image)],
      specs: p.specs.map(([labelEn, labelTh, valueEn, valueTh]) => ({ labelEn, labelTh, valueEn, valueTh: valueTh ?? valueEn })),
      documents,
      relatedIds: [],
      ...EMPTY_SEO,
    })
    // Spread creation dates so "newest first" sorting is meaningful.
    const createdAt = new Date(base + i * 9 * 86_400_000)
    const [row] = await db
      .insert(t.products)
      .values({
        sku: input.sku,
        slug: input.slug,
        categoryId: input.categoryId,
        nameEn: input.nameEn,
        nameTh: input.nameTh,
        summaryEn: input.summaryEn,
        summaryTh: input.summaryTh,
        descriptionEn: input.descriptionEn,
        descriptionTh: input.descriptionTh,
        applicationsEn: input.applicationsEn,
        applicationsTh: input.applicationsTh,
        status: input.status,
        publishedAt: input.status === 'published' ? createdAt : null,
        createdAt,
        updatedAt: createdAt,
        ...EMPTY_SEO,
      })
      .returning({ id: t.products.id })
    const productId = row.id
    ids.set(p.sku, productId)
    await db.insert(t.productImages).values(input.imageIds.map((mediaId, sort) => ({ productId, mediaId, sort })))
    await db.insert(t.productSpecs).values(input.specs.map((s, sort) => ({ productId, ...s, sort })))
    if (input.documents.length) await db.insert(t.productDocuments).values(input.documents.map((d, sort) => ({ productId, ...d, sort })))
  }
  for (const p of PRODUCTS) {
    const rel = p.related.map((sku) => ids.get(sku)).filter((v): v is number => typeof v === 'number')
    if (rel.length) await db.insert(t.productRelations).values(rel.map((relatedProductId, sort) => ({ productId: ids.get(p.sku)!, relatedProductId, sort })))
  }
  log(`${ids.size} products (${DRAFT_SKUS.size} draft)`)
  return ids
}

async function seedNews(img: (n: string) => number) {
  const catIds = new Map<string, number>()
  for (const [i, c] of ARTICLE_CATEGORIES.entries()) {
    const v = articleCategorySchema.parse(c)
    const [row] = await db
      .insert(t.articleCategories)
      .values({ ...v, sort: i })
      .returning({ id: t.articleCategories.id })
    catIds.set(c.slug, row.id)
  }
  for (const a of ARTICLES) {
    const v = articleSchema.parse({
      ...a,
      categoryId: catIds.get(a.category) ?? null,
      featuredImageId: img(a.image),
      ogImageId: null,
      publishedAt: a.status === 'published' ? a.publishedAt : null,
      ...EMPTY_SEO,
      ...a.seo,
    })
    const when = v.publishedAt ?? new Date()
    await db.insert(t.articles).values({
      slug: v.slug,
      categoryId: v.categoryId,
      titleEn: v.titleEn,
      titleTh: v.titleTh,
      excerptEn: v.excerptEn,
      excerptTh: v.excerptTh,
      bodyEn: v.bodyEn,
      bodyTh: v.bodyTh,
      featuredImageId: v.featuredImageId,
      status: v.status,
      publishedAt: v.publishedAt,
      createdAt: when,
      updatedAt: when,
      seoTitleEn: v.seoTitleEn,
      seoTitleTh: v.seoTitleTh,
      seoDescriptionEn: v.seoDescriptionEn,
      seoDescriptionTh: v.seoDescriptionTh,
      noindex: v.noindex,
    })
  }
  log(`${catIds.size} article categories, ${ARTICLES.length} articles`)
}

async function seedProjects(img: (n: string) => number) {
  const ids = new Map<string, number>()
  for (const [i, p] of PROJECTS.entries()) {
    const v = projectSchema.parse({ ...p, coverImageId: img(p.cover), galleryIds: p.gallery.map(img), status: 'published', ...EMPTY_SEO })
    const [row] = await db
      .insert(t.projects)
      .values({
        slug: v.slug,
        titleEn: v.titleEn,
        titleTh: v.titleTh,
        industryEn: v.industryEn,
        industryTh: v.industryTh,
        locationEn: v.locationEn,
        locationTh: v.locationTh,
        year: v.year,
        summaryEn: v.summaryEn,
        summaryTh: v.summaryTh,
        challengeEn: v.challengeEn,
        challengeTh: v.challengeTh,
        solutionEn: v.solutionEn,
        solutionTh: v.solutionTh,
        outcomeEn: v.outcomeEn,
        outcomeTh: v.outcomeTh,
        coverImageId: v.coverImageId,
        status: v.status,
        sort: i,
        ...EMPTY_SEO,
      })
      .returning({ id: t.projects.id })
    ids.set(p.slug, row.id)
    await db.insert(t.projectImages).values(v.galleryIds.map((mediaId, sort) => ({ projectId: row.id, mediaId, sort })))
  }
  log(`${ids.size} projects`)
  return ids
}

async function seedPages(ctx: Parameters<typeof buildPages>[0]) {
  const list = buildPages(ctx)
  for (const p of list) {
    const meta = pageMetaSchema.parse({
      titleEn: p.titleEn,
      titleTh: p.titleTh,
      descriptionEn: p.descriptionEn,
      descriptionTh: p.descriptionTh,
      ogImageId: p.ogImage ? ctx.img(p.ogImage) : null,
      ...EMPTY_SEO,
      seoTitleEn: p.seoTitleEn ?? '',
      seoTitleTh: p.seoTitleTh ?? '',
    })
    const [page] = await db
      .insert(t.pages)
      .values({ key: p.key, path: p.path, status: 'draft', ...meta })
      .returning({ id: t.pages.id })
    for (const [sort, s] of p.sections.entries()) {
      if (!getSectionDef(s.type)) throw new Error(`Page ${p.key}: unknown section type ${s.type}`)
      const parsed = buildSectionSchema(s.type).safeParse(s.content)
      if (!parsed.success) {
        throw new Error(`Page ${p.key}, section ${sort + 1} (${s.type}) is invalid:\n${parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`)
      }
      await db.insert(t.pageSections).values({ pageId: page.id, type: s.type, sort, visible: s.visible ?? true, content: parsed.data })
    }
    const snapshot = await buildPageSnapshot(page.id)
    await db
      .update(t.pages)
      .set({ status: 'published', publishedSnapshot: snapshot, publishedAt: new Date(), hasUnpublishedChanges: false })
      .where(sql`${t.pages.id} = ${page.id}`)
  }
  log(`${list.length} pages (published)`)
}

async function seedNavigation() {
  let count = 0
  async function insert(menu: 'header' | 'footer', items: SeedNav[], parentId: number | null) {
    for (const [sort, item] of items.entries()) {
      const v = navItemSchema.parse({
        menu,
        parentId,
        labelEn: item.labelEn,
        labelTh: item.labelTh,
        linkType: item.href.startsWith('https://') ? 'external' : 'internal',
        href: item.href,
        openInNewTab: false,
        visible: true,
      })
      const [row] = await db
        .insert(t.navigationItems)
        .values({ ...v, sort })
        .returning({ id: t.navigationItems.id })
      count++
      if (item.children?.length) await insert(menu, item.children, row.id)
    }
  }
  await insert('header', HEADER_NAV, null)
  await insert('footer', FOOTER_NAV, null)
  log(`${count} navigation items`)
}

async function main() {
  const force = process.argv.includes('--force')
  if (await hasContent()) {
    if (!force) {
      console.error('✖ The database already contains content. Use `npm run db:seed -- --force` to replace content and media (users and inquiries are kept).')
      process.exitCode = 1
      return
    }
    await wipeContent()
  }
  console.log('Seeding demonstration content…')
  const media = await seedMedia()
  const img = (n: string) => {
    const id = media.get(n)
    if (!id) throw new Error(`Unknown seed image: ${n}`)
    return id
  }
  await seedSettings(img)
  const catIds = await seedCategories(img)
  const prodIds = await seedProducts(img, catIds)
  await seedNews(img)
  const projIds = await seedProjects(img)
  const lookup = (map: Map<string, number>, kind: string) => (key: string) => {
    const id = map.get(key)
    if (!id) throw new Error(`Unknown ${kind}: ${key}`)
    return id
  }
  await seedPages({ img, cat: lookup(catIds, 'category'), prod: lookup(prodIds, 'product'), proj: lookup(projIds, 'project') })
  await seedNavigation()
  await clearRouteCache()
  console.log('✔ Demonstration content loaded and the page cache cleared. Create an administrator with `npm run admin:create`; restart a running application.')
}

main()
  .catch((err) => {
    console.error('✖ Seed failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
