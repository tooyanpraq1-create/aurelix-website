import { z } from 'zod'

/**
 * Controlled, reusable page sections.
 * Each section type declares its fields once; the same definition drives
 *   1) the admin editor form (components/admin/section-editor.tsx),
 *   2) server-side validation (buildSectionSchema), and
 *   3) the public renderer (components/site/sections.tsx).
 * There is intentionally no free-form drag-and-drop page builder.
 */

export type FieldKind =
  | 'text' // localized single line  { en, th }
  | 'textarea' // localized multi-line { en, th }
  | 'markdown' // localized Markdown   { en, th }
  | 'plain' // language-neutral short text (e.g. "IP66", "2019")
  | 'href' // internal path "/products" or external https:// URL
  | 'image' // media id | null
  | 'number'
  | 'select'
  | 'productIds'
  | 'categoryIds'
  | 'projectIds'
  | 'items'

export type FieldDef = {
  name: string
  label: string
  kind: FieldKind
  required?: boolean
  help?: string
  max?: number
  options?: { value: string; label: string }[]
  min?: number
  fields?: FieldDef[] // for kind = 'items'
  maxItems?: number
}

export type SectionDef = {
  type: string
  label: string
  description: string
  fields: FieldDef[]
}

const eyebrow: FieldDef = { name: 'eyebrow', label: 'Eyebrow label', kind: 'text', max: 60, help: 'Short label above the heading, e.g. "Capabilities".' }
const heading: FieldDef = { name: 'heading', label: 'Heading', kind: 'text', required: true, max: 140 }
const optionalHeading: FieldDef = { name: 'heading', label: 'Heading', kind: 'text', max: 140 }
const intro: FieldDef = { name: 'intro', label: 'Introduction', kind: 'textarea', max: 600 }

export const SECTION_DEFS: SectionDef[] = [
  {
    type: 'hero',
    label: 'Hero',
    description: 'Full-width image with headline and up to two buttons. Use once, at the top of the homepage.',
    fields: [
      eyebrow,
      { ...heading, max: 90 },
      { name: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 280 },
      { name: 'image', label: 'Hero image', kind: 'image', required: true, help: 'Landscape image, at least 2000 px wide.' },
      { name: 'cta1Label', label: 'Primary button label', kind: 'text', max: 40 },
      { name: 'cta1Href', label: 'Primary button link', kind: 'href' },
      { name: 'cta2Label', label: 'Secondary button label', kind: 'text', max: 40 },
      { name: 'cta2Href', label: 'Secondary button link', kind: 'href' },
    ],
  },
  {
    type: 'pageHeader',
    label: 'Page header',
    description: 'Title area for inner pages with optional background image.',
    fields: [eyebrow, heading, intro, { name: 'image', label: 'Background image', kind: 'image' }],
  },
  {
    type: 'intro',
    label: 'Introduction with key facts',
    description: 'Company introduction text with a row of key facts.',
    fields: [
      eyebrow,
      heading,
      { name: 'body', label: 'Text', kind: 'markdown', max: 4000 },
      {
        name: 'facts',
        label: 'Key facts',
        kind: 'items',
        maxItems: 4,
        fields: [
          { name: 'value', label: 'Value', kind: 'plain', required: true, max: 20, help: 'A unit after the figure, such as "24,000 m²", is shown smaller.' },
          { name: 'label', label: 'Label', kind: 'text', required: true, max: 60 },
        ],
      },
      { name: 'factsNote', label: 'Facts footnote', kind: 'text', max: 200, help: 'Use this to mark demonstration figures.' },
    ],
  },
  {
    type: 'textImage',
    label: 'Text and image',
    description: 'Two-column block: text with optional bullet points next to an image.',
    fields: [
      eyebrow,
      heading,
      { name: 'body', label: 'Text', kind: 'markdown', max: 4000 },
      { name: 'image', label: 'Image', kind: 'image' },
      {
        name: 'imagePosition',
        label: 'Image position',
        kind: 'select',
        options: [
          { value: 'right', label: 'Right' },
          { value: 'left', label: 'Left' },
        ],
      },
      { name: 'bullets', label: 'Bullet points', kind: 'items', maxItems: 8, fields: [{ name: 'text', label: 'Text', kind: 'text', required: true, max: 160 }] },
      { name: 'linkLabel', label: 'Link label', kind: 'text', max: 40 },
      { name: 'linkHref', label: 'Link', kind: 'href' },
    ],
  },
  {
    type: 'featureGrid',
    label: 'Feature grid',
    description: 'Grid of capabilities, values or industries, optionally with images.',
    fields: [
      eyebrow,
      heading,
      intro,
      {
        name: 'columns',
        label: 'Columns (desktop)',
        kind: 'select',
        options: [
          { value: '3', label: '3 columns' },
          { value: '2', label: '2 columns' },
          { value: '4', label: '4 columns' },
        ],
      },
      {
        name: 'tone',
        label: 'Background',
        kind: 'select',
        options: [
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Graphite' },
        ],
      },
      {
        name: 'items',
        label: 'Items',
        kind: 'items',
        maxItems: 12,
        fields: [
          { name: 'title', label: 'Title', kind: 'text', required: true, max: 80 },
          { name: 'text', label: 'Text', kind: 'textarea', max: 400 },
          { name: 'image', label: 'Image (optional)', kind: 'image' },
          { name: 'href', label: 'Link (optional)', kind: 'href' },
        ],
      },
    ],
  },
  {
    type: 'stats',
    label: 'Figures',
    description: 'Large figures with labels. Mark demonstration figures in the footnote.',
    fields: [
      eyebrow,
      optionalHeading,
      { name: 'note', label: 'Footnote', kind: 'text', max: 200 },
      {
        name: 'items',
        label: 'Figures',
        kind: 'items',
        maxItems: 6,
        fields: [
          { name: 'value', label: 'Value', kind: 'plain', required: true, max: 16 },
          { name: 'unit', label: 'Unit', kind: 'text', max: 16 },
          { name: 'label', label: 'Label', kind: 'text', required: true, max: 80 },
        ],
      },
    ],
  },
  {
    type: 'timeline',
    label: 'Timeline',
    description: 'Company history milestones.',
    fields: [
      eyebrow,
      heading,
      { name: 'note', label: 'Footnote', kind: 'text', max: 200 },
      {
        name: 'items',
        label: 'Milestones',
        kind: 'items',
        maxItems: 12,
        fields: [
          { name: 'year', label: 'Year', kind: 'plain', required: true, max: 10 },
          { name: 'title', label: 'Title', kind: 'text', required: true, max: 90 },
          { name: 'text', label: 'Text', kind: 'textarea', max: 300 },
        ],
      },
    ],
  },
  {
    type: 'steps',
    label: 'Process steps',
    description: 'Numbered process, e.g. manufacturing or inspection steps.',
    fields: [
      eyebrow,
      heading,
      intro,
      {
        name: 'items',
        label: 'Steps',
        kind: 'items',
        maxItems: 10,
        fields: [
          { name: 'title', label: 'Title', kind: 'text', required: true, max: 80 },
          { name: 'text', label: 'Text', kind: 'textarea', max: 400 },
        ],
      },
    ],
  },
  {
    type: 'gallery',
    label: 'Image gallery',
    description: 'Grid of images with captions.',
    fields: [
      eyebrow,
      optionalHeading,
      {
        name: 'items',
        label: 'Images',
        kind: 'items',
        maxItems: 12,
        fields: [
          { name: 'image', label: 'Image', kind: 'image', required: true },
          { name: 'caption', label: 'Caption', kind: 'text', max: 120 },
        ],
      },
    ],
  },
  {
    type: 'specTable',
    label: 'Table',
    description: 'Two-column table, e.g. equipment list or testing capabilities.',
    fields: [
      eyebrow,
      heading,
      intro,
      {
        name: 'items',
        label: 'Rows',
        kind: 'items',
        maxItems: 24,
        fields: [
          { name: 'label', label: 'Item', kind: 'text', required: true, max: 100 },
          { name: 'value', label: 'Specification', kind: 'text', required: true, max: 160 },
          { name: 'note', label: 'Note', kind: 'text', max: 100 },
        ],
      },
    ],
  },
  {
    type: 'certifications',
    label: 'Certifications',
    description: 'Certification / standard list. Always mark fictional demonstration certificates.',
    fields: [
      eyebrow,
      heading,
      intro,
      { name: 'note', label: 'Disclaimer', kind: 'text', max: 240, required: true, help: 'Required: states that the certificates are demonstration data.' },
      {
        name: 'items',
        label: 'Certificates',
        kind: 'items',
        maxItems: 8,
        fields: [
          { name: 'code', label: 'Standard', kind: 'plain', required: true, max: 40 },
          { name: 'title', label: 'Title', kind: 'text', required: true, max: 100 },
          { name: 'text', label: 'Scope', kind: 'textarea', max: 300 },
        ],
      },
    ],
  },
  {
    type: 'featuredProducts',
    label: 'Featured products',
    description: 'Hand-picked published products.',
    fields: [
      eyebrow,
      heading,
      intro,
      { name: 'productIds', label: 'Products', kind: 'productIds', help: 'Only published products are shown on the website.' },
      { name: 'linkLabel', label: 'Link label', kind: 'text', max: 40 },
    ],
  },
  {
    type: 'categoryGrid',
    label: 'Product categories',
    description: 'Category tiles. Leave empty to show all published categories.',
    fields: [eyebrow, heading, intro, { name: 'categoryIds', label: 'Categories', kind: 'categoryIds' }],
  },
  {
    type: 'featuredProjects',
    label: 'Featured projects',
    description: 'Selected published projects. Leave empty to show the latest.',
    fields: [eyebrow, heading, intro, { name: 'projectIds', label: 'Projects', kind: 'projectIds' }, { name: 'linkLabel', label: 'Link label', kind: 'text', max: 40 }],
  },
  {
    type: 'latestNews',
    label: 'Latest news',
    description: 'Most recent published articles.',
    fields: [eyebrow, heading, { name: 'count', label: 'Number of articles', kind: 'number', min: 1, max: 6 }, { name: 'linkLabel', label: 'Link label', kind: 'text', max: 40 }],
  },
  {
    type: 'cta',
    label: 'Call to action',
    description: 'Prominent banner with one button.',
    fields: [
      eyebrow,
      heading,
      { name: 'text', label: 'Text', kind: 'textarea', max: 400 },
      { name: 'buttonLabel', label: 'Button label', kind: 'text', max: 40, required: true },
      { name: 'buttonHref', label: 'Button link', kind: 'href', required: true },
      { name: 'image', label: 'Background image', kind: 'image' },
    ],
  },
  {
    type: 'departments',
    label: 'Departments',
    description: 'Department contact cards (contact page).',
    fields: [
      eyebrow,
      heading,
      { name: 'note', label: 'Footnote', kind: 'text', max: 200 },
      {
        name: 'items',
        label: 'Departments',
        kind: 'items',
        maxItems: 8,
        fields: [
          { name: 'name', label: 'Department', kind: 'text', required: true, max: 80 },
          { name: 'text', label: 'Description', kind: 'textarea', max: 300 },
          { name: 'email', label: 'Email', kind: 'plain', max: 120 },
          { name: 'phone', label: 'Phone', kind: 'plain', max: 40 },
        ],
      },
    ],
  },
  {
    type: 'contactForm',
    label: 'Inquiry form',
    description: 'The website inquiry form with company contact details.',
    fields: [eyebrow, heading, intro],
  },
  {
    type: 'richText',
    label: 'Rich text',
    description: 'Formatted text (Markdown), e.g. legal pages.',
    fields: [eyebrow, optionalHeading, { name: 'body', label: 'Text', kind: 'markdown', max: 20000, required: true }],
  },
]

export const SECTION_TYPES = SECTION_DEFS.map((d) => d.type)
export function getSectionDef(type: string) {
  return SECTION_DEFS.find((d) => d.type === type)
}

/* ───────────── validation ───────────── */

const HREF_PATTERN = /^(\/(?!\/)[A-Za-z0-9\-._~/?#=&%]*|https:\/\/[^\s<>"']+|mailto:[^\s<>"']+|tel:\+?[0-9 ()-]+)$/

export function isSafeHref(value: string) {
  return HREF_PATTERN.test(value)
}

function ltextSchema(field: FieldDef) {
  const max = field.max ?? 10000
  const en = field.required
    ? z.string().trim().min(1, `${field.label} (English) is required`).max(max, `${field.label} is too long (max ${max})`)
    : z.string().trim().max(max, `${field.label} is too long (max ${max})`)
  return z.object({ en, th: z.string().trim().max(max, `${field.label} (Thai) is too long (max ${max})`) })
}

function fieldSchema(field: FieldDef): z.ZodType {
  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'markdown':
      return ltextSchema(field)
    case 'plain': {
      const base = z.string().trim().max(field.max ?? 200, `${field.label} is too long`)
      return field.required ? base.min(1, `${field.label} is required`) : base
    }
    case 'href': {
      const base = z
        .string()
        .trim()
        .max(500)
        .refine((v) => v === '' || isSafeHref(v), `${field.label} must start with "/" (internal page) or "https://" (external site)`)
      return field.required ? base.refine((v) => v !== '', `${field.label} is required`) : base
    }
    case 'image':
      return field.required
        ? z.number({ error: `${field.label} is required` }).int().positive()
        : z.number().int().positive().nullable()
    case 'number':
      return z
        .number()
        .int()
        .min(field.min ?? 0)
        .max(field.max ?? 1000)
    case 'select':
      return z.enum((field.options ?? []).map((o) => o.value) as [string, ...string[]])
    case 'productIds':
    case 'categoryIds':
    case 'projectIds':
      return z.array(z.number().int().positive()).max(24)
    case 'items': {
      const shape: Record<string, z.ZodType> = {}
      for (const f of field.fields ?? []) shape[f.name] = fieldSchema(f)
      return z.array(z.object(shape)).max(field.maxItems ?? 20, `${field.label}: too many items`)
    }
  }
}

export function buildSectionSchema(type: string) {
  const def = getSectionDef(type)
  if (!def) throw new Error(`Unknown section type: ${type}`)
  const shape: Record<string, z.ZodType> = {}
  for (const f of def.fields) shape[f.name] = fieldSchema(f)
  return z.object(shape)
}

/* ───────────── defaults & helpers ───────────── */

function emptyValue(field: FieldDef): unknown {
  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'markdown':
      return { en: '', th: '' }
    case 'plain':
    case 'href':
      return ''
    case 'image':
      return null
    case 'number':
      return field.min ?? 3
    case 'select':
      return field.options?.[0]?.value ?? ''
    case 'productIds':
    case 'categoryIds':
    case 'projectIds':
    case 'items':
      return []
  }
}

export function emptyItem(fields: FieldDef[]) {
  const o: Record<string, unknown> = {}
  for (const f of fields) o[f.name] = emptyValue(f)
  return o
}

export function defaultContent(type: string): Record<string, unknown> {
  const def = getSectionDef(type)
  if (!def) return {}
  return emptyItem(def.fields)
}

/** Fills missing keys with defaults so older content keeps working when a section type gains fields. */
export function normalizeContent(type: string, content: unknown): Record<string, unknown> {
  const def = getSectionDef(type)
  const base = defaultContent(type)
  if (!def || !content || typeof content !== 'object') return base
  const c = content as Record<string, unknown>
  const out: Record<string, unknown> = { ...base }
  for (const f of def.fields) {
    if (c[f.name] === undefined) continue
    if (f.kind === 'items' && Array.isArray(c[f.name])) {
      out[f.name] = (c[f.name] as Record<string, unknown>[]).map((item) => ({ ...emptyItem(f.fields ?? []), ...item }))
    } else {
      out[f.name] = c[f.name]
    }
  }
  return out
}

/** Collects every media id referenced by section content (used for rendering and "media usage"). */
export function collectImageIds(type: string, content: Record<string, unknown>): number[] {
  const def = getSectionDef(type)
  if (!def) return []
  const ids: number[] = []
  const walk = (fields: FieldDef[], obj: Record<string, unknown>) => {
    for (const f of fields) {
      const v = obj[f.name]
      if (f.kind === 'image' && typeof v === 'number') ids.push(v)
      if (f.kind === 'items' && Array.isArray(v)) for (const it of v) walk(f.fields ?? [], it as Record<string, unknown>)
    }
  }
  walk(def.fields, content)
  return ids
}
