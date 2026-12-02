'use client'

import { SEO_LIMITS, seoDescription, seoTitle, thaiCoverage, visibleLength, type SeoSource } from '@/lib/seo/effective'
import { Checkbox, FormSection, TextArea, TextInput } from './fields'
import { MediaField } from './media-picker'
import { useAdminSite } from './site-context'

export type SeoValue = {
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

/** The content fields search engines fall back to when the SEO fields are empty. */
export type SeoFallback = { nameEn: string; nameTh: string; textEn: string; textTh: string; qualifier?: string }

function Preview({ lang, title, description, url, thaiNote }: { lang: 'en' | 'th'; title: string; description: string; url: string; thaiNote?: string }) {
  const titleLength = visibleLength(title)
  const descriptionLength = visibleLength(description.trim())
  const notes: string[] = []
  if (titleLength > SEO_LIMITS.titleMax) notes.push(`The title has ${titleLength} characters. Search engines may cut it off after about ${SEO_LIMITS.titleMax}.`)
  if (!description.trim()) notes.push('No description. Search engines will choose text from the page.')
  else if (descriptionLength > SEO_LIMITS.descriptionMax) notes.push(`The description has ${descriptionLength} characters and may be shortened after about ${SEO_LIMITS.descriptionMax}.`)
  else if (descriptionLength < SEO_LIMITS.descriptionMin) notes.push(`The description is short (${descriptionLength} characters).`)
  if (thaiNote) notes.push(thaiNote)
  return (
    <div className="border border-titanium-200 bg-titanium-50 p-4" role="group" aria-label={`Search result preview, ${lang === 'en' ? 'English' : 'Thai'}`}>
      <p className="type-label mb-2 !text-[0.6875rem] text-titanium-600">Search result preview · {lang.toUpperCase()}</p>
      <div lang={lang}>
        <p className="truncate font-mono text-[0.75rem] text-signal-green">{url}</p>
        <p className="mt-0.5 text-[1.05rem] leading-snug text-blue-700">{title}</p>
        <p className="mt-1 line-clamp-3 text-[0.85rem] text-graphite-800">{description}</p>
      </div>
      {notes.length ? (
        <ul className="mt-2 space-y-1">
          {notes.map((n) => (
            <li key={n} className="text-[0.75rem] font-medium text-signal-amber">
              {n}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * SEO fields shared by pages, products, categories, articles and projects. The previews use the same
 * helpers as the public pages, so they show exactly the title and description search engines receive.
 */
export function SeoSection({
  value,
  onChange,
  errors,
  fallback,
  urlPath,
  ogImageId,
  onOgImage,
}: {
  value: SeoValue
  onChange: (patch: Partial<SeoValue>) => void
  errors: Record<string, string>
  fallback: SeoFallback
  /** Public path without the language prefix, e.g. "/products/ax-wm" ("/" for the homepage). */
  urlPath: string
  ogImageId?: number | null
  onOgImage?: (id: number | null) => void
}) {
  const site = useAdminSite()
  const src: SeoSource = { ...fallback, ...value }
  const company = { en: site.companyEn, th: site.companyTh }
  const host = site.siteUrl.replace(/^https?:\/\//, '')
  const url = (lang: 'en' | 'th') => `${host}/${lang}${urlPath === '/' ? '' : urlPath}`
  const thai = thaiCoverage(src)
  const missingThai = [!thai.title && 'title', !thai.description && 'description'].filter(Boolean).join(' and ')
  return (
    <FormSection
      id="seo"
      title="Search engines & sharing"
      description={`Optional. Leave the fields empty to use the title and summary automatically. Aim for titles of up to ${SEO_LIMITS.titleMax} characters and descriptions of ${SEO_LIMITS.descriptionMin}–${SEO_LIMITS.descriptionMax} characters.`}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Preview lang="en" title={seoTitle('en', src, company)} description={seoDescription('en', src)} url={url('en')} />
        <Preview
          lang="th"
          title={seoTitle('th', src, company)}
          description={seoDescription('th', src)}
          url={url('th')}
          thaiNote={missingThai ? `Thai visitors see the English ${missingThai}. Add Thai text to fix this.` : undefined}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TextInput label="SEO title · EN" value={value.seoTitleEn} onChange={(v) => onChange({ seoTitleEn: v })} error={errors.seoTitleEn} max={70} lang="en" />
        <TextInput label="SEO title · TH" value={value.seoTitleTh} onChange={(v) => onChange({ seoTitleTh: v })} error={errors.seoTitleTh} max={70} lang="th" />
        <TextArea label="Meta description · EN" value={value.seoDescriptionEn} onChange={(v) => onChange({ seoDescriptionEn: v })} error={errors.seoDescriptionEn} max={170} rows={3} lang="en" />
        <TextArea label="Meta description · TH" value={value.seoDescriptionTh} onChange={(v) => onChange({ seoDescriptionTh: v })} error={errors.seoDescriptionTh} max={170} rows={3} lang="th" />
      </div>
      {onOgImage ? (
        <MediaField
          label="Social sharing image"
          value={ogImageId ?? null}
          onChange={onOgImage}
          error={errors.ogImageId}
          help="Shown when the page is shared on LinkedIn, Facebook or messaging apps. Defaults to the main image. Ideal size 1200×630."
        />
      ) : null}
      <Checkbox
        label="Hide from search engines (noindex)"
        checked={value.noindex}
        onChange={(v) => onChange({ noindex: v })}
        help="The page stays visible to visitors but asks search engines not to index it and leaves it out of the sitemap."
      />
    </FormSection>
  )
}
