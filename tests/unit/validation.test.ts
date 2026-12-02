import { describe, expect, it } from 'vitest'
import { inquiryReference } from '@/lib/inquiry-reference'
import { buildSectionSchema, collectImageIds, defaultContent } from '@/lib/sections'
import { slugify } from '@/lib/utils'
import { fieldErrors, inquirySchema, navItemSchema, passwordSchema, productSchema, settingsSchema, slugSchema } from '@/lib/validation'

describe('slugs', () => {
  it('accepts lowercase words separated by single hyphens', () => {
    expect(slugSchema.parse(' Control-Panel-X1 ')).toBe('control-panel-x1')
  })
  it('rejects spaces, double hyphens and other characters', () => {
    for (const bad of ['a b', 'a--b', '-ab', 'ab-', 'ตู้', 'a/b', 'a']) expect(slugSchema.safeParse(bad).success).toBe(false)
  })
  it('slugify produces a valid slug from a product name', () => {
    expect(slugify('AX-CP PLC Control Panel (AX-CP-0810)')).toBe('ax-cp-plc-control-panel-ax-cp-0810')
  })
})

describe('product validation', () => {
  it('reports missing required fields with field names', () => {
    const r = productSchema.safeParse({})
    expect(r.success).toBe(false)
    if (!r.success) {
      const errors = fieldErrors(r.error)
      expect(Object.keys(errors)).toEqual(expect.arrayContaining(['sku', 'slug']))
    }
  })
  const draft = {
    sku: ' ax-test-01 ',
    slug: 'test-product',
    categoryId: '',
    nameEn: 'Test product',
    nameTh: '',
    summaryEn: '',
    summaryTh: '',
    descriptionEn: '',
    descriptionTh: '',
    applicationsEn: '',
    applicationsTh: '',
    status: 'draft',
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
  it('saves an incomplete draft and normalises the SKU to upper case', () => {
    const r = productSchema.safeParse(draft)
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.sku).toBe('AX-TEST-01')
  })
  it('rejects SKUs with spaces or symbols', () => {
    expect(productSchema.safeParse({ ...draft, sku: 'AX TEST' }).success).toBe(false)
    expect(productSchema.safeParse({ ...draft, sku: 'AX<1>' }).success).toBe(false)
  })
  it('requires a category, a summary and an image before publishing', () => {
    const r = productSchema.safeParse({ ...draft, status: 'published' })
    expect(r.success).toBe(false)
    if (!r.success) expect(Object.keys(fieldErrors(r.error))).toEqual(expect.arrayContaining(['categoryId', 'summaryEn', 'imageIds']))
  })
})

describe('inquiries', () => {
  const valid = {
    name: 'Somchai Example',
    company: 'Example Co.',
    email: 'buyer@example.com',
    phone: '+66 2 000 0000',
    country: 'Thailand',
    department: 'sales',
    subject: 'Enclosures',
    message: 'We need twenty wall-mount enclosures for a new line.',
    consent: true,
    productId: '',
    locale: 'en',
    sourcePath: '/contact',
  }
  it('accepts a complete inquiry', () => {
    expect(inquirySchema.safeParse(valid).success).toBe(true)
  })
  it('requires consent, a valid email and a meaningful message', () => {
    const r = inquirySchema.safeParse({ ...valid, consent: false, email: 'not-an-email', message: 'Hi' })
    expect(r.success).toBe(false)
    if (!r.success) expect(fieldErrors(r.error)).toMatchObject({ consent: 'consentRequired', email: 'emailInvalid', message: 'messageShort' })
  })
  it('formats the visitor reference', () => {
    expect(inquiryReference(42)).toBe('INQ-000042')
  })
})

describe('navigation links', () => {
  const item = { menu: 'header', parentId: null, labelEn: 'Products', labelTh: '', linkType: 'internal', href: '/products', openInNewTab: false, visible: true }
  it('accepts internal paths and https links', () => {
    expect(navItemSchema.safeParse(item).success).toBe(true)
    expect(navItemSchema.safeParse({ ...item, linkType: 'external', href: 'https://example.com' }).success).toBe(true)
  })
  it('rejects protocol-relative, non-https and script links', () => {
    for (const [linkType, href] of [
      ['internal', '//evil.example'],
      ['internal', 'products'],
      ['external', 'http://example.com'],
      ['external', 'javascript:alert(1)'],
    ]) {
      expect(navItemSchema.safeParse({ ...item, linkType, href }).success).toBe(false)
    }
  })
})

describe('settings', () => {
  it('only accepts https social links and a valid display email', () => {
    const r = settingsSchema.safeParse({ companyNameEn: 'X', socialLinkedin: 'http://linkedin.example', contactEmail: 'nope' })
    expect(r.success).toBe(false)
    if (!r.success) expect(Object.keys(fieldErrors(r.error))).toEqual(expect.arrayContaining(['socialLinkedin', 'contactEmail']))
  })
})

describe('passwords', () => {
  it('requires at least 12 characters and refuses a repeated character', () => {
    expect(passwordSchema.safeParse('short').success).toBe(false)
    expect(passwordSchema.safeParse('aaaaaaaaaaaaaaaa').success).toBe(false)
    expect(passwordSchema.safeParse('correct horse battery staple').success).toBe(true)
  })
})

describe('page sections', () => {
  it('requires a hero heading and image before the section can be saved', () => {
    const r = buildSectionSchema('hero').safeParse(defaultContent('hero'))
    expect(r.success).toBe(false)
    if (!r.success) expect(Object.keys(fieldErrors(r.error))).toEqual(expect.arrayContaining(['heading.en', 'image']))
  })
  it('accepts a complete hero and reports the images it uses', () => {
    const content = { ...defaultContent('hero'), heading: { en: 'Engineering tomorrow', th: '' }, image: 7, cta1Label: { en: 'Products', th: '' }, cta1Href: '/products' }
    expect(buildSectionSchema('hero').safeParse(content).success).toBe(true)
    expect(collectImageIds('hero', content)).toEqual([7])
  })
  it('rejects unsafe button links', () => {
    const content = { ...defaultContent('hero'), heading: { en: 'X', th: '' }, image: 7, cta1Href: 'javascript:alert(1)' }
    expect(buildSectionSchema('hero').safeParse(content).success).toBe(false)
  })
})
