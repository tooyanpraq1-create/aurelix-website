import Link from 'next/link'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { cx } from '@/lib/utils'
import { ArrowLeft, ArrowRight } from '@/components/icons'

/** Builds "/path?x=1&page=2" while dropping empty values and page=1. */
export function buildHref(path: string, params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    if (k === 'page' && Number(v) <= 1) continue
    sp.set(k, String(v))
  }
  const qs = sp.toString()
  return qs ? `${path}?${qs}` : path
}

function pageWindow(page: number, pageCount: number): Array<number | 'gap'> {
  const pages = new Set([1, pageCount, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pageCount))
  const sorted = [...pages].sort((a, b) => a - b)
  const out: Array<number | 'gap'> = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

export function Pagination({
  page,
  pageCount,
  path,
  params,
  dict,
}: {
  page: number
  pageCount: number
  path: string
  params: Record<string, string | number | undefined | null>
  dict: Dictionary
}) {
  if (pageCount <= 1) return null
  const href = (p: number) => buildHref(path, { ...params, page: p })
  const cell = 'flex min-h-11 min-w-11 items-center justify-center px-3 text-sm font-semibold'
  return (
    <nav aria-label={dict.pagination} className="mt-14 flex items-center justify-between gap-4 border-t border-titanium-200 pt-6">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={cx(cell, 'gap-2 text-graphite-950 hover:text-blue-700')}>
          <ArrowLeft size={18} />
          {dict.previous}
        </Link>
      ) : (
        <span className={cx(cell, 'gap-2 text-titanium-600')} aria-hidden="true">
          <ArrowLeft size={18} />
          {dict.previous}
        </span>
      )}
      <ol className="hidden items-center gap-1 sm:flex">
        {pageWindow(page, pageCount).map((p, i) =>
          p === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-2 text-titanium-600">
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`${dict.page} ${p}`}
                className={cx(cell, p === page ? 'bg-graphite-950 text-white' : 'text-graphite-950 hover:bg-titanium-100')}
              >
                {p}
              </Link>
            </li>
          ),
        )}
      </ol>
      <p className="text-sm text-titanium-600 sm:hidden">
        {dict.page} {page} / {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={href(page + 1)} rel="next" className={cx(cell, 'gap-2 text-graphite-950 hover:text-blue-700')}>
          {dict.next}
          <ArrowRight size={18} />
        </Link>
      ) : (
        <span className={cx(cell, 'gap-2 text-titanium-600')} aria-hidden="true">
          {dict.next}
          <ArrowRight size={18} />
        </span>
      )}
    </nav>
  )
}

/** Reads a single query-string value (Next passes string | string[] | undefined). */
export function param(value: string | string[] | undefined, max = 100): string {
  const v = Array.isArray(value) ? value[0] : value
  return (v ?? '').trim().slice(0, max)
}

export function pageParam(value: string | string[] | undefined): number {
  const n = Number.parseInt(param(value, 6), 10)
  return Number.isFinite(n) && n >= 1 ? n : 1
}
