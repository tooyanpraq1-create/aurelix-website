import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminPageHeader, Card, EmptyState, FilterBar, KeyValue, MetricCard, Notice, Pager, qs, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { ISSUE_LABELS, seoAudit, type SeoIssue, type SeoRow, type SeoType } from '@/lib/data/admin-seo'
import { SEO_LIMITS, visibleLength } from '@/lib/seo/effective'
import { getSettings } from '@/lib/data/public'
import { siteUrl } from '@/lib/seo'
import { cx } from '@/lib/utils'

export const metadata: Metadata = { title: 'SEO overview' }
const PAGE_SIZE = 25

const TYPE_LABELS: Record<SeoType, string> = { page: 'Page', category: 'Product category', product: 'Product', article: 'News article', project: 'Project' }
const ISSUES = Object.keys(ISSUE_LABELS) as SeoIssue[]
const VISIBILITY = { public: 'Public', hidden: 'Not public', noindex: 'Public, hidden from search engines', sitemap: 'In the sitemap' } as const

function Counter({ text, max, min }: { text: string; max: number; min?: number }) {
  const n = visibleLength(text.trim())
  const bad = n > max || (min !== undefined && n > 0 && n < min)
  return (
    <span className={cx('ml-1.5 whitespace-nowrap font-mono text-[0.6875rem]', bad ? 'font-semibold text-signal-amber' : 'text-titanium-600')}>
      {n}/{max}
      <span className="sr-only">{bad ? ' characters, outside the recommended length' : ' characters'}</span>
    </span>
  )
}

function Snippet({ row, lang }: { row: SeoRow; lang: 'en' | 'th' }) {
  const title = row.title[lang]
  const description = row.description[lang]
  return (
    <div lang={lang} className="min-w-[15rem] max-w-[24rem]">
      <p className="text-[0.86rem] font-medium leading-snug text-blue-700">
        {title}
        <Counter text={title} max={SEO_LIMITS.titleMax} />
      </p>
      {description.trim() ? (
        <p className="mt-1 line-clamp-3 text-[0.8rem] leading-relaxed text-titanium-600">
          {description}
          <Counter text={description} max={SEO_LIMITS.descriptionMax} min={SEO_LIMITS.descriptionMin} />
        </p>
      ) : (
        <p className="mt-1 text-[0.8rem] font-medium text-signal-red" lang="en">
          No description
        </p>
      )}
    </div>
  )
}

export default async function SeoOverviewPage({ searchParams }: PageProps<'/admin/seo'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const q = str(sp.q).trim().slice(0, 100)
  const type = (Object.keys(TYPE_LABELS) as SeoType[]).find((t) => t === sp.type) ?? ''
  const issue = sp.issue === 'any' ? 'any' : (ISSUES.find((i) => i === sp.issue) ?? '')
  const visibility = (Object.keys(VISIBILITY) as (keyof typeof VISIBILITY)[]).find((v) => v === sp.visibility) ?? ''
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1))

  const [rows, settings] = await Promise.all([seoAudit(), getSettings()])
  const publicRows = rows.filter((r) => r.isPublic)
  const inSitemap = rows.filter((r) => r.inSitemap).length
  const needAttention = publicRows.filter((r) => r.issues.length).length
  const thaiMissing = publicRows.filter((r) => r.issues.includes('thai-missing')).length
  const hiddenFromSearch = publicRows.filter((r) => r.noindex).length

  const needle = q.toLowerCase()
  const filtered = rows.filter((r) => {
    if (type && r.type !== type) return false
    if (issue === 'any' && !r.issues.length) return false
    if (issue && issue !== 'any' && !r.issues.includes(issue)) return false
    if (visibility === 'public' && !r.isPublic) return false
    if (visibility === 'hidden' && r.isPublic) return false
    if (visibility === 'noindex' && !(r.isPublic && r.noindex)) return false
    if (visibility === 'sitemap' && !r.inSitemap) return false
    if (needle && !`${r.name} ${r.path} ${r.title.en} ${r.title.th}`.toLowerCase().includes(needle)) return false
    return true
  })
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const base = siteUrl()
  const localhost = /\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(base)

  return (
    <>
      <AdminPageHeader
        title="SEO overview"
        description="How every page, category, product, article and project appears in search results, in English and Thai. When no SEO text is set, the website uses the name and summary automatically — this overview shows exactly what search engines receive."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Indexable items" value={inSitemap} hint={`${inSitemap * 2} URLs in sitemap.xml (EN + TH)`} href={`/admin/seo${qs({ visibility: 'sitemap' })}`} />
        <MetricCard label="Public items to improve" value={needAttention} hint="Length, missing text or translation" href={`/admin/seo${qs({ issue: 'any', visibility: 'public' })}`} />
        <MetricCard label="Thai falls back to English" value={thaiMissing} hint="Public items without Thai search text" href={`/admin/seo${qs({ issue: 'thai-missing', visibility: 'public' })}`} />
        <MetricCard label="Hidden from search engines" value={hiddenFromSearch} hint="Public, but marked noindex" href={`/admin/seo${qs({ visibility: 'noindex' })}`} />
      </div>

      {localhost ? (
        <div className="mb-6">
          <Notice tone="warning" title="The public website address is not configured">
            Canonical links, language alternates and the sitemap currently point to <span className="font-mono">{base}</span>. Set <span className="font-mono">SITE_URL</span> to the real domain before going live (see the installation guide).
          </Notice>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="Site-wide settings">
          <KeyValue
            items={[
              { label: 'Website address', value: <span className="font-mono text-[0.8rem]">{base}</span> },
              {
                label: 'Sitemap',
                value: (
                  <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="adm-link">
                    /sitemap.xml<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ),
              },
              {
                label: 'robots.txt',
                value: (
                  <>
                    <a href="/robots.txt" target="_blank" rel="noreferrer" className="adm-link">
                      /robots.txt<span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    <span className="text-titanium-600">— blocks /admin and draft previews</span>
                  </>
                ),
              },
              {
                label: 'Default share image',
                value: settings.defaultOgImage ? (
                  'Set'
                ) : (
                  <span className="text-signal-amber">
                    Not set —{' '}
                    <Link href="/admin/settings" className="adm-link">
                      choose one in Site settings
                    </Link>
                  </span>
                ),
              },
            ]}
          />
        </Card>
        <Card title="Built in automatically">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-graphite-800">
            <li>Canonical URL and English/Thai language alternates (hreflang, x-default = English) on every public page.</li>
            <li>Open Graph and Twitter card tags, using the item’s share image or the default one.</li>
            <li>Structured data: Organization and WebSite on every page, Product on product pages, NewsArticle on news, BreadcrumbList on inner pages.</li>
            <li>Drafts, unpublished items, previews, search results and the admin are never indexed or listed in the sitemap.</li>
          </ul>
          <p className="adm-help mt-3">
            Guideline: titles up to about {SEO_LIMITS.titleMax} characters and descriptions of {SEO_LIMITS.descriptionMin}–{SEO_LIMITS.descriptionMax} characters are usually shown in full. Thai vowel and tone marks are not counted.
          </p>
        </Card>
      </div>

      <FilterBar clearHref={q || type || issue || visibility ? '/admin/seo' : undefined}>
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="seo-q" className="adm-label mb-1.5">
            Search
          </label>
          <input id="seo-q" name="q" type="search" defaultValue={q} className="adm-input" placeholder="Name, URL or title" />
        </div>
        <div>
          <label htmlFor="seo-type" className="adm-label mb-1.5">
            Type
          </label>
          <select id="seo-type" name="type" defaultValue={type} className="adm-input">
            <option value="">All types</option>
            {(Object.keys(TYPE_LABELS) as SeoType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="seo-issue" className="adm-label mb-1.5">
            Check
          </label>
          <select id="seo-issue" name="issue" defaultValue={issue} className="adm-input">
            <option value="">Everything</option>
            <option value="any">Anything to improve</option>
            {ISSUES.map((i) => (
              <option key={i} value={i}>
                {ISSUE_LABELS[i]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="seo-vis" className="adm-label mb-1.5">
            Visibility
          </label>
          <select id="seo-vis" name="visibility" defaultValue={visibility} className="adm-input">
            <option value="">Any</option>
            {(Object.keys(VISIBILITY) as (keyof typeof VISIBILITY)[]).map((v) => (
              <option key={v} value={v}>
                {VISIBILITY[v]}
              </option>
            ))}
          </select>
        </div>
      </FilterBar>

      <p className="mb-3 text-sm text-titanium-600" role="status">
        {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
      </p>
      {visible.length === 0 ? (
        <EmptyState title="Nothing matches these filters" />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[64rem]">
            <caption className="sr-only">Search appearance of website content</caption>
            <thead>
              <tr>
                <th scope="col">Content</th>
                <th scope="col">English search result</th>
                <th scope="col">Thai search result</th>
                <th scope="col">Search engines</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.key} className="align-top">
                  <td className="min-w-[13rem] max-w-[18rem]">
                    <Link href={r.editHref} className="adm-link font-semibold text-graphite-950">
                      {r.name}
                    </Link>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.75rem] text-titanium-600">
                      {TYPE_LABELS[r.type]} <StatusBadge status={r.status} />
                    </p>
                    <p className="mt-1 break-all font-mono text-[0.72rem] text-titanium-600">{r.path}</p>
                    {!r.customTitle || !r.customDescription ? (
                      <p className="mt-1 text-[0.72rem] text-titanium-600">
                        Automatic {[!r.customTitle && 'title', !r.customDescription && 'description'].filter(Boolean).join(' and ')}
                      </p>
                    ) : null}
                    {r.issues.length ? (
                      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="To improve">
                        {r.issues.map((i) => (
                          <li key={i} className="border border-[#f0d2a6] bg-[#fff8ec] px-1.5 py-0.5 text-[0.7rem] font-medium text-signal-amber">
                            {ISSUE_LABELS[i]}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {r.note ? <p className="mt-2 text-[0.75rem] text-signal-amber">{r.note}</p> : null}
                  </td>
                  <td>
                    <Snippet row={r} lang="en" />
                  </td>
                  <td>
                    <Snippet row={r} lang="th" />
                  </td>
                  <td className="whitespace-nowrap text-[0.8rem]">
                    {!r.isPublic ? (
                      <span className="text-titanium-600">Not public</span>
                    ) : r.noindex ? (
                      <span className="font-medium text-signal-amber">Hidden (noindex)</span>
                    ) : (
                      <span className="text-signal-green">Indexed · in sitemap</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={pageCount} href={(p) => `/admin/seo${qs({ q, type, issue, visibility, page: p })}`} />
    </>
  )
}
