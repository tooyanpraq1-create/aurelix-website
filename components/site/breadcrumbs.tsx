import Link from 'next/link'
import type { Locale } from '@/lib/i18n/config'
import { absoluteUrl, jsonLd, localePath } from '@/lib/seo'
import { cx } from '@/lib/utils'

export type Crumb = { label: string; path?: string }

/** Visible breadcrumb trail + BreadcrumbList structured data. Paths are without the language prefix. */
export function Breadcrumbs({ items, locale, label, homeLabel, dark = false, className }: { items: Crumb[]; locale: Locale; label: string; homeLabel: string; dark?: boolean; className?: string }) {
  const all: Crumb[] = [{ label: homeLabel, path: '/' }, ...items]
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.path ? { item: absoluteUrl(localePath(locale, c.path)) } : {}),
    })),
  }
  return (
    <>
      <nav aria-label={label} className={className}>
        <ol className={cx('flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.72rem] uppercase tracking-[0.08em]', dark ? 'text-titanium-400' : 'text-titanium-600')}>
          {all.map((c, i) => {
            const last = i === all.length - 1
            return (
              <li key={`${c.label}-${i}`} className="flex items-center gap-2">
                {i > 0 ? <span aria-hidden="true" className="opacity-50">/</span> : null}
                {last || !c.path ? (
                  <span aria-current={last ? 'page' : undefined} className={cx(dark ? 'text-titanium-200' : 'text-graphite-950', 'line-clamp-1 max-w-[18rem] normal-case tracking-normal')}>
                    {c.label}
                  </span>
                ) : (
                  <Link href={localePath(locale, c.path)} className={cx('transition-colors', dark ? 'hover:text-white' : 'hover:text-blue-700')}>
                    {c.label}
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
    </>
  )
}
