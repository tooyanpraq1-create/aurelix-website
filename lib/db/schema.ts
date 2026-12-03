import { sql } from 'drizzle-orm'
import {
  pgTable,
  pgEnum,
  serial,
  bigserial,
  integer,
  text,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  primaryKey,
  check,
  customType,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core'

/* ───────────────────────── Enums ───────────────────────── */

export const userRole = pgEnum('user_role', ['admin', 'editor'])
export const contentStatus = pgEnum('content_status', ['draft', 'published', 'unpublished', 'archived'])
export const mediaKind = pgEnum('media_kind', ['image', 'document'])
export const inquiryStatus = pgEnum('inquiry_status', ['new', 'read', 'closed'])
export const inquiryType = pgEnum('inquiry_type', ['general', 'product'])
export const navMenu = pgEnum('nav_menu', ['header', 'footer'])
export const linkType = pgEnum('link_type', ['internal', 'external'])
export const locale = pgEnum('locale', ['en', 'th'])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}

/** SEO columns shared by publishable content types. */
const seoColumns = {
  seoTitleEn: text('seo_title_en').notNull().default(''),
  seoTitleTh: text('seo_title_th').notNull().default(''),
  seoDescriptionEn: text('seo_description_en').notNull().default(''),
  seoDescriptionTh: text('seo_description_th').notNull().default(''),
  noindex: boolean('noindex').notNull().default(false),
}

/* ───────────────────────── Users & security ───────────────────────── */

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: userRole('role').notNull().default('editor'),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    passwordChangedAt: timestamp('password_changed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('users_email_unique').on(t.email),
    check('users_email_lowercase', sql`${t.email} = lower(${t.email})`),
  ],
)

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 hex of the session token. The raw token only exists in the user's cookie. */
    id: text('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    idleExpiresAt: timestamp('idle_expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    ip: text('ip'),
    userAgent: text('user_agent'),
  },
  (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expires_idx').on(t.expiresAt)],
)

export const loginAttempts = pgTable(
  'login_attempts',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    email: text('email').notNull(),
    ip: text('ip').notNull(),
    success: boolean('success').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('login_attempts_email_idx').on(t.email, t.createdAt), index('login_attempts_ip_idx').on(t.ip, t.createdAt)],
)

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull().defaultNow(),
})

export const activityLog = pgTable(
  'activity_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    entityLabel: text('entity_label').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('activity_created_idx').on(t.createdAt)],
)

/* ───────────────────────── Media ───────────────────────── */

export const media = pgTable(
  'media',
  {
    id: serial('id').primaryKey(),
    kind: mediaKind('kind').notNull(),
    /** Random, unguessable file name inside storage/uploads. Changes when the file is replaced. */
    storageKey: text('storage_key').notNull(),
    /** Editable display file name (used for downloads). */
    fileName: text('file_name').notNull(),
    originalName: text('original_name').notNull(),
    title: text('title').notNull().default(''),
    altEn: text('alt_en').notNull().default(''),
    altTh: text('alt_th').notNull().default(''),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    width: integer('width'),
    height: integer('height'),
    uploadedBy: integer('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('media_storage_key_unique').on(t.storageKey),
    index('media_kind_idx').on(t.kind),
    index('media_created_idx').on(t.createdAt),
    check('media_size_positive', sql`${t.sizeBytes} > 0`),
  ],
)

/** Binary data. node-postgres reads and writes bytea columns as Buffers. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => 'bytea',
})

/**
 * File contents when MEDIA_STORAGE=database (the default on Vercel, whose functions have no persistent disk).
 * One row per storage key of the media table; with disk storage the files live in UPLOAD_DIR instead.
 */
export const mediaFiles = pgTable('media_files', {
  storageKey: text('storage_key').primaryKey(),
  data: bytea('data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/* ───────────────────────── Site settings ───────────────────────── */

export const siteSettings = pgTable(
  'site_settings',
  {
    id: integer('id').primaryKey().default(1),
    companyNameEn: text('company_name_en').notNull(),
    companyNameTh: text('company_name_th').notNull(),
    taglineEn: text('tagline_en').notNull().default(''),
    taglineTh: text('tagline_th').notNull().default(''),
    logoMediaId: integer('logo_media_id').references(() => media.id, { onDelete: 'set null' }),
    defaultOgImageId: integer('default_og_image_id').references(() => media.id, { onDelete: 'set null' }),
    footerImageId: integer('footer_image_id').references(() => media.id, { onDelete: 'set null' }),
    contactEmail: text('contact_email').notNull().default(''),
    phone: text('phone').notNull().default(''),
    addressEn: text('address_en').notNull().default(''),
    addressTh: text('address_th').notNull().default(''),
    businessHoursEn: text('business_hours_en').notNull().default(''),
    businessHoursTh: text('business_hours_th').notNull().default(''),
    socialLinkedin: text('social_linkedin').notNull().default(''),
    socialYoutube: text('social_youtube').notNull().default(''),
    socialFacebook: text('social_facebook').notNull().default(''),
    footerTextEn: text('footer_text_en').notNull().default(''),
    footerTextTh: text('footer_text_th').notNull().default(''),
    demoNoticeEn: text('demo_notice_en').notNull().default(''),
    demoNoticeTh: text('demo_notice_th').notNull().default(''),
    showDemoNotice: boolean('show_demo_notice').notNull().default(true),
    defaultLocale: locale('default_locale').notNull().default('en'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [check('site_settings_singleton', sql`${t.id} = 1`)],
)

/* ───────────────────────── Pages ───────────────────────── */

export const pages = pgTable(
  'pages',
  {
    id: serial('id').primaryKey(),
    /** Stable system key that maps to a public route (home, about, manufacturing …). */
    key: text('key').notNull(),
    path: text('path').notNull(),
    status: contentStatus('status').notNull().default('draft'),
    titleEn: text('title_en').notNull(),
    titleTh: text('title_th').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    descriptionTh: text('description_th').notNull().default(''),
    ...seoColumns,
    ogImageId: integer('og_image_id').references(() => media.id, { onDelete: 'set null' }),
    /** Everything the public site renders, frozen at the moment of publishing. */
    publishedSnapshot: jsonb('published_snapshot'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    hasUnpublishedChanges: boolean('has_unpublished_changes').notNull().default(false),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('pages_key_unique').on(t.key), uniqueIndex('pages_path_unique').on(t.path), index('pages_status_idx').on(t.status)],
)

export const pageSections = pgTable(
  'page_sections',
  {
    id: serial('id').primaryKey(),
    pageId: integer('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    sort: integer('sort').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    content: jsonb('content').notNull().default({}),
    ...timestamps,
  },
  (t) => [index('page_sections_page_idx').on(t.pageId, t.sort)],
)

/* ───────────────────────── Catalog ───────────────────────── */

export const productCategories = pgTable(
  'product_categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    nameEn: text('name_en').notNull(),
    nameTh: text('name_th').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    descriptionTh: text('description_th').notNull().default(''),
    imageMediaId: integer('image_media_id').references(() => media.id, { onDelete: 'set null' }),
    sort: integer('sort').notNull().default(0),
    status: contentStatus('status').notNull().default('draft'),
    ...seoColumns,
    ...timestamps,
  },
  (t) => [uniqueIndex('product_categories_slug_unique').on(t.slug), index('product_categories_sort_idx').on(t.status, t.sort)],
)

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    sku: text('sku').notNull(),
    slug: text('slug').notNull(),
    categoryId: integer('category_id').references(() => productCategories.id, { onDelete: 'restrict' }),
    nameEn: text('name_en').notNull(),
    nameTh: text('name_th').notNull().default(''),
    summaryEn: text('summary_en').notNull().default(''),
    summaryTh: text('summary_th').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    descriptionTh: text('description_th').notNull().default(''),
    /** One application per line. */
    applicationsEn: text('applications_en').notNull().default(''),
    applicationsTh: text('applications_th').notNull().default(''),
    status: contentStatus('status').notNull().default('draft'),
    ...seoColumns,
    ogImageId: integer('og_image_id').references(() => media.id, { onDelete: 'set null' }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('products_sku_unique').on(t.sku),
    uniqueIndex('products_slug_unique').on(t.slug),
    index('products_category_idx').on(t.categoryId),
    index('products_status_idx').on(t.status),
  ],
)

export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    mediaId: integer('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [uniqueIndex('product_images_unique').on(t.productId, t.mediaId), index('product_images_media_idx').on(t.mediaId)],
)

export const productDocuments = pgTable(
  'product_documents',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    mediaId: integer('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    titleEn: text('title_en').notNull(),
    titleTh: text('title_th').notNull().default(''),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [index('product_documents_product_idx').on(t.productId), index('product_documents_media_idx').on(t.mediaId)],
)

export const productSpecs = pgTable(
  'product_specs',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    labelEn: text('label_en').notNull(),
    labelTh: text('label_th').notNull().default(''),
    valueEn: text('value_en').notNull(),
    valueTh: text('value_th').notNull().default(''),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [index('product_specs_product_idx').on(t.productId, t.sort)],
)

export const productRelations = pgTable(
  'product_relations',
  {
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    relatedProductId: integer('related_product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.relatedProductId] }),
    check('product_relations_not_self', sql`${t.productId} <> ${t.relatedProductId}`),
  ],
)

/* ───────────────────────── News ───────────────────────── */

export const articleCategories = pgTable(
  'article_categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    nameEn: text('name_en').notNull(),
    nameTh: text('name_th').notNull().default(''),
    sort: integer('sort').notNull().default(0),
    ...timestamps,
  },
  (t) => [uniqueIndex('article_categories_slug_unique').on(t.slug)],
)

export const articles = pgTable(
  'articles',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    categoryId: integer('category_id').references(() => articleCategories.id, { onDelete: 'set null' }),
    titleEn: text('title_en').notNull(),
    titleTh: text('title_th').notNull().default(''),
    excerptEn: text('excerpt_en').notNull().default(''),
    excerptTh: text('excerpt_th').notNull().default(''),
    bodyEn: text('body_en').notNull().default(''),
    bodyTh: text('body_th').notNull().default(''),
    featuredImageId: integer('featured_image_id').references(() => media.id, { onDelete: 'set null' }),
    status: contentStatus('status').notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...seoColumns,
    ogImageId: integer('og_image_id').references(() => media.id, { onDelete: 'set null' }),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('articles_slug_unique').on(t.slug),
    index('articles_status_published_idx').on(t.status, t.publishedAt),
    index('articles_category_idx').on(t.categoryId),
  ],
)

/* ───────────────────────── Projects ───────────────────────── */

export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    titleEn: text('title_en').notNull(),
    titleTh: text('title_th').notNull().default(''),
    industryEn: text('industry_en').notNull().default(''),
    industryTh: text('industry_th').notNull().default(''),
    locationEn: text('location_en').notNull().default(''),
    locationTh: text('location_th').notNull().default(''),
    year: integer('year'),
    summaryEn: text('summary_en').notNull().default(''),
    summaryTh: text('summary_th').notNull().default(''),
    challengeEn: text('challenge_en').notNull().default(''),
    challengeTh: text('challenge_th').notNull().default(''),
    solutionEn: text('solution_en').notNull().default(''),
    solutionTh: text('solution_th').notNull().default(''),
    outcomeEn: text('outcome_en').notNull().default(''),
    outcomeTh: text('outcome_th').notNull().default(''),
    coverImageId: integer('cover_image_id').references(() => media.id, { onDelete: 'set null' }),
    status: contentStatus('status').notNull().default('draft'),
    sort: integer('sort').notNull().default(0),
    ...seoColumns,
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('projects_slug_unique').on(t.slug), index('projects_status_idx').on(t.status, t.sort)],
)

export const projectImages = pgTable(
  'project_images',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    mediaId: integer('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [uniqueIndex('project_images_unique').on(t.projectId, t.mediaId), index('project_images_media_idx').on(t.mediaId)],
)

/* ───────────────────────── Navigation ───────────────────────── */

export const navigationItems = pgTable(
  'navigation_items',
  {
    id: serial('id').primaryKey(),
    menu: navMenu('menu').notNull(),
    parentId: integer('parent_id').references((): AnyPgColumn => navigationItems.id, { onDelete: 'cascade' }),
    labelEn: text('label_en').notNull(),
    labelTh: text('label_th').notNull().default(''),
    linkType: linkType('link_type').notNull().default('internal'),
    href: text('href').notNull(),
    openInNewTab: boolean('open_in_new_tab').notNull().default(false),
    visible: boolean('visible').notNull().default(true),
    sort: integer('sort').notNull().default(0),
    ...timestamps,
  },
  (t) => [index('navigation_menu_idx').on(t.menu, t.parentId, t.sort)],
)

/* ───────────────────────── Inquiries ───────────────────────── */

export const inquiries = pgTable(
  'inquiries',
  {
    id: serial('id').primaryKey(),
    type: inquiryType('type').notNull().default('general'),
    status: inquiryStatus('status').notNull().default('new'),
    name: text('name').notNull(),
    company: text('company').notNull().default(''),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    country: text('country').notNull().default(''),
    department: text('department').notNull().default('general'),
    subject: text('subject').notNull().default(''),
    message: text('message').notNull(),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    /** SKU + name at submission time, kept even if the product is later renamed or deleted. */
    productReference: text('product_reference').notNull().default(''),
    locale: locale('locale').notNull().default('en'),
    consent: boolean('consent').notNull().default(false),
    ipHash: text('ip_hash').notNull().default(''),
    userAgent: text('user_agent').notNull().default(''),
    sourcePath: text('source_path').notNull().default(''),
    readAt: timestamp('read_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('inquiries_status_idx').on(t.status, t.createdAt), index('inquiries_created_idx').on(t.createdAt)],
)

export const inquiryNotes = pgTable(
  'inquiry_notes',
  {
    id: serial('id').primaryKey(),
    inquiryId: integer('inquiry_id')
      .notNull()
      .references(() => inquiries.id, { onDelete: 'cascade' }),
    authorId: integer('author_id').references(() => users.id, { onDelete: 'set null' }),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('inquiry_notes_inquiry_idx').on(t.inquiryId)],
)

export type User = typeof users.$inferSelect
export type Media = typeof media.$inferSelect
export type Product = typeof products.$inferSelect
export type ProductCategory = typeof productCategories.$inferSelect
export type Article = typeof articles.$inferSelect
export type ArticleCategory = typeof articleCategories.$inferSelect
export type Project = typeof projects.$inferSelect
export type Page = typeof pages.$inferSelect
export type PageSection = typeof pageSections.$inferSelect
export type NavigationItem = typeof navigationItems.$inferSelect
export type Inquiry = typeof inquiries.$inferSelect
export type SiteSettings = typeof siteSettings.$inferSelect
export type ContentStatus = (typeof contentStatus.enumValues)[number]
export type Role = (typeof userRole.enumValues)[number]
