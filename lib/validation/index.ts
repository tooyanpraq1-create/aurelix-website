import { z } from 'zod'
import { SLUG_PATTERN } from '@/lib/utils'
import { isSafeHref } from '@/lib/sections'

/* ───────────── shared pieces ───────────── */

export const STATUSES = ['draft', 'published', 'unpublished', 'archived'] as const
export const statusSchema = z.enum(STATUSES, { error: 'Invalid publication status' })

const str = (label: string, max: number) => z.string().trim().max(max, `${label} must be at most ${max} characters`)
const reqStr = (label: string, max: number) => str(label, max).min(1, `${label} is required`)

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'URL slug must be at least 2 characters')
  .max(80, 'URL slug must be at most 80 characters')
  .regex(SLUG_PATTERN, 'URL slug may contain only lowercase letters, numbers and single hyphens (e.g. "control-panel-x1")')

const optionalId = z.preprocess(
  (v) => (v === '' || v === null || v === undefined || v === 'null' ? null : Number(v)),
  z.number().int().positive().nullable(),
)

/** SEO fields. Title ≤ 70 and description ≤ 170 characters keep snippets from being truncated. */
export const seoSchema = z.object({
  seoTitleEn: str('SEO title (EN)', 70),
  seoTitleTh: str('SEO title (TH)', 70),
  seoDescriptionEn: str('Meta description (EN)', 170),
  seoDescriptionTh: str('Meta description (TH)', 170),
  noindex: z.boolean(),
})

/* ───────────── products ───────────── */

export const specRowSchema = z.object({
  labelEn: reqStr('Specification label', 80),
  labelTh: str('Specification label (TH)', 80),
  valueEn: reqStr('Specification value', 200),
  valueTh: str('Specification value (TH)', 200),
})

export const productDocumentSchema = z.object({
  mediaId: z.number({ error: 'Choose a document from the media library' }).int().positive('Choose a document from the media library'),
  titleEn: reqStr('Document title', 120),
  titleTh: str('Document title (TH)', 120),
})

export const productSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, 'SKU must be at least 3 characters')
      .max(40, 'SKU must be at most 40 characters')
      .regex(/^[A-Z0-9][A-Z0-9-_.]*$/, 'SKU may contain only letters, numbers, "-", "_" and "."'),
    slug: slugSchema,
    categoryId: optionalId,
    nameEn: reqStr('Product name (EN)', 140),
    nameTh: str('Product name (TH)', 140),
    summaryEn: str('Summary (EN)', 400),
    summaryTh: str('Summary (TH)', 400),
    descriptionEn: str('Description (EN)', 20000),
    descriptionTh: str('Description (TH)', 20000),
    applicationsEn: str('Applications (EN)', 3000),
    applicationsTh: str('Applications (TH)', 3000),
    status: statusSchema,
    ogImageId: optionalId,
    imageIds: z.array(z.number().int().positive()).max(12, 'A product can have at most 12 images'),
    specs: z.array(specRowSchema).max(40, 'A product can have at most 40 specification rows'),
    documents: z.array(productDocumentSchema).max(12, 'A product can have at most 12 documents'),
    relatedIds: z.array(z.number().int().positive()).max(8, 'A product can have at most 8 related products'),
  })
  .merge(seoSchema)
  .superRefine((v, ctx) => {
    if (v.status === 'published') {
      if (!v.categoryId) ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'A category is required before publishing' })
      if (!v.summaryEn) ctx.addIssue({ code: 'custom', path: ['summaryEn'], message: 'A short summary is required before publishing' })
      if (v.imageIds.length === 0) ctx.addIssue({ code: 'custom', path: ['imageIds'], message: 'At least one image is required before publishing' })
    }
  })
export type ProductInput = z.infer<typeof productSchema>

/* ───────────── categories ───────────── */

export const categorySchema = z
  .object({
    slug: slugSchema,
    nameEn: reqStr('Category name (EN)', 100),
    nameTh: str('Category name (TH)', 100),
    descriptionEn: str('Description (EN)', 1200),
    descriptionTh: str('Description (TH)', 1200),
    imageMediaId: optionalId,
    status: statusSchema,
  })
  .merge(seoSchema)
export type CategoryInput = z.infer<typeof categorySchema>

/* ───────────── articles ───────────── */

export const articleSchema = z
  .object({
    slug: slugSchema,
    categoryId: optionalId,
    titleEn: reqStr('Title (EN)', 160),
    titleTh: str('Title (TH)', 160),
    excerptEn: str('Excerpt (EN)', 400),
    excerptTh: str('Excerpt (TH)', 400),
    bodyEn: str('Article body (EN)', 50000),
    bodyTh: str('Article body (TH)', 50000),
    featuredImageId: optionalId,
    ogImageId: optionalId,
    status: statusSchema,
    publishedAt: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : new Date(String(v))),
      z.date({ error: 'Invalid publication date' }).nullable(),
    ),
  })
  .merge(seoSchema)
  .superRefine((v, ctx) => {
    if (v.status === 'published') {
      if (!v.bodyEn) ctx.addIssue({ code: 'custom', path: ['bodyEn'], message: 'Article text is required before publishing' })
      if (!v.excerptEn) ctx.addIssue({ code: 'custom', path: ['excerptEn'], message: 'An excerpt is required before publishing' })
    }
  })
export type ArticleInput = z.infer<typeof articleSchema>

export const articleCategorySchema = z.object({
  slug: slugSchema,
  nameEn: reqStr('Name (EN)', 80),
  nameTh: str('Name (TH)', 80),
})

/* ───────────── projects ───────────── */

export const projectSchema = z
  .object({
    slug: slugSchema,
    titleEn: reqStr('Title (EN)', 160),
    titleTh: str('Title (TH)', 160),
    industryEn: reqStr('Industry (EN)', 80),
    industryTh: str('Industry (TH)', 80),
    locationEn: str('Location (EN)', 120),
    locationTh: str('Location (TH)', 120),
    year: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
      z.number().int().min(1950, 'Year looks wrong').max(2100, 'Year looks wrong').nullable(),
    ),
    summaryEn: str('Summary (EN)', 500),
    summaryTh: str('Summary (TH)', 500),
    challengeEn: str('Challenge (EN)', 4000),
    challengeTh: str('Challenge (TH)', 4000),
    solutionEn: str('Solution (EN)', 4000),
    solutionTh: str('Solution (TH)', 4000),
    outcomeEn: str('Outcome (EN)', 4000),
    outcomeTh: str('Outcome (TH)', 4000),
    coverImageId: optionalId,
    galleryIds: z.array(z.number().int().positive()).max(12),
    status: statusSchema,
  })
  .merge(seoSchema)
  .superRefine((v, ctx) => {
    if (v.status === 'published' && !v.coverImageId) {
      ctx.addIssue({ code: 'custom', path: ['coverImageId'], message: 'A cover image is required before publishing' })
    }
  })
export type ProjectInput = z.infer<typeof projectSchema>

/* ───────────── pages ───────────── */

export const pageMetaSchema = z
  .object({
    titleEn: reqStr('Page title (EN)', 120),
    titleTh: str('Page title (TH)', 120),
    descriptionEn: str('Page description (EN)', 300),
    descriptionTh: str('Page description (TH)', 300),
    ogImageId: optionalId,
  })
  .merge(seoSchema)

/* ───────────── navigation ───────────── */

export const navItemSchema = z
  .object({
    id: z.number().int().positive().optional(),
    menu: z.enum(['header', 'footer']),
    parentId: optionalId,
    labelEn: reqStr('Label (EN)', 40),
    labelTh: str('Label (TH)', 40),
    linkType: z.enum(['internal', 'external']),
    href: reqStr('Link', 500),
    openInNewTab: z.boolean(),
    visible: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.linkType === 'internal' && !/^\/(?!\/)[A-Za-z0-9\-._~/?#=&%]*$/.test(v.href)) {
      ctx.addIssue({ code: 'custom', path: ['href'], message: 'Internal links must start with "/", e.g. /products (the language prefix is added automatically)' })
    }
    if (v.linkType === 'external' && !/^https:\/\/[^\s<>"']+$/.test(v.href)) {
      ctx.addIssue({ code: 'custom', path: ['href'], message: 'External links must be full https:// addresses' })
    }
  })

/* ───────────── settings ───────────── */

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https:\/\/[^\s<>"']+$/.test(v), `${label} must be a full https:// address`)

export const settingsSchema = z.object({
  companyNameEn: reqStr('Company name (EN)', 120),
  companyNameTh: str('Company name (TH)', 120),
  taglineEn: str('Tagline (EN)', 160),
  taglineTh: str('Tagline (TH)', 160),
  logoMediaId: optionalId,
  defaultOgImageId: optionalId,
  footerImageId: optionalId,
  contactEmail: z.string().trim().max(200).refine((v) => v === '' || z.email().safeParse(v).success, 'Display email must be a valid email address'),
  phone: str('Phone', 60),
  addressEn: str('Address (EN)', 400),
  addressTh: str('Address (TH)', 400),
  businessHoursEn: str('Business hours (EN)', 160),
  businessHoursTh: str('Business hours (TH)', 160),
  socialLinkedin: optionalUrl('LinkedIn URL'),
  socialYoutube: optionalUrl('YouTube URL'),
  socialFacebook: optionalUrl('Facebook URL'),
  footerTextEn: str('Footer text (EN)', 500),
  footerTextTh: str('Footer text (TH)', 500),
  demoNoticeEn: str('Demo notice (EN)', 300),
  demoNoticeTh: str('Demo notice (TH)', 300),
  showDemoNotice: z.boolean(),
  defaultLocale: z.enum(['en', 'th']),
})

/* ───────────── users ───────────── */

/** OWASP: length over complexity rules — 12+ characters, max 128, no forced composition. */
export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be at most 128 characters')
  .refine((v) => !/^(.)\1+$/.test(v), 'Password cannot be a single repeated character')

export const userCreateSchema = z.object({
  name: reqStr('Name', 100),
  email: z.email('Enter a valid email address').trim().toLowerCase().max(200),
  role: z.enum(['admin', 'editor']),
  password: passwordSchema,
})

export const userUpdateSchema = z.object({
  name: reqStr('Name', 100),
  role: z.enum(['admin', 'editor']),
  isActive: z.boolean(),
})

/* ───────────── media ───────────── */

export const mediaMetaSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, 'File name is required')
    .max(120, 'File name is too long')
    .regex(/^[^\\/:*?"<>|]+$/, 'File name contains invalid characters'),
  title: str('Title', 160),
  altEn: str('Alternative text (EN)', 250),
  altTh: str('Alternative text (TH)', 250),
})

/* ───────────── public inquiry ───────────── */

export const DEPARTMENTS = ['general', 'sales', 'engineering', 'quality', 'media'] as const

/** Error messages are dictionary keys; the public form translates them. */
export const inquirySchema = z.object({
  name: z.string().trim().min(1, 'nameRequired').max(120, 'tooLong'),
  company: z.string().trim().max(160, 'tooLong'),
  email: z.email('emailInvalid').trim().max(200, 'tooLong'),
  phone: z
    .string()
    .trim()
    .max(40, 'tooLong')
    .refine((v) => v === '' || /^[+0-9 ()\-.]{6,40}$/.test(v), 'phoneInvalid'),
  country: z.string().trim().max(80, 'tooLong'),
  department: z.enum(DEPARTMENTS, { error: 'departmentInvalid' }),
  subject: z.string().trim().max(200, 'tooLong'),
  message: z.string().trim().min(20, 'messageShort').max(5000, 'messageLong'),
  consent: z.literal(true, { error: 'consentRequired' }),
  productId: z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number().int().positive().nullable()),
  locale: z.enum(['en', 'th']),
  sourcePath: z.string().max(300).default(''),
})
export type InquiryInput = z.infer<typeof inquirySchema>

export const inquiryStatusSchema = z.enum(['new', 'read', 'closed'])
export const inquiryNoteSchema = z.object({ body: reqStr('Note', 4000) })

export { isSafeHref }

/** Flattens Zod issues into { "field.path": "message" } for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form'
    if (!out[key]) out[key] = issue.message
  }
  return out
}
