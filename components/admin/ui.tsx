import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ChevronRight, FileIcon, ImageIcon } from '@/components/icons'
import { cx } from '@/lib/utils'

/** Server-safe presentational building blocks for the admin. */

export function AdminPageHeader({
  title,
  description,
  actions,
  back,
  eyebrow,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { href: string; label: string }
  eyebrow?: string
}) {
  return (
    <header className="mb-8">
      {back ? (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1.5 text-sm text-titanium-600 hover:text-graphite-950">
          <ArrowLeft size={16} />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? <p className="type-label mb-2 text-titanium-600">{eyebrow}</p> : null}
          <h1 className="type-wide text-2xl font-semibold tracking-tight text-graphite-950 sm:text-3xl">{title}</h1>
          {description ? <div className="mt-2 max-w-3xl text-[0.95rem] text-titanium-600">{description}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  )
}

export type AnyStatus = 'draft' | 'published' | 'unpublished' | 'archived' | 'new' | 'read' | 'closed'

const STATUS_STYLE: Record<AnyStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-titanium-100 text-graphite-800 border-titanium-300' },
  published: { label: 'Published', className: 'bg-[#e8f5ee] text-signal-green border-[#b6dcc6]' },
  unpublished: { label: 'Unpublished', className: 'bg-[#fff4e5] text-signal-amber border-[#f0d2a6]' },
  archived: { label: 'Archived', className: 'bg-white text-titanium-600 border-titanium-300 border-dashed' },
  new: { label: 'New', className: 'bg-blue-100 text-blue-700 border-[#c3d3ff]' },
  read: { label: 'Read', className: 'bg-titanium-100 text-graphite-800 border-titanium-300' },
  closed: { label: 'Closed', className: 'bg-white text-titanium-600 border-titanium-300' },
}

export function StatusBadge({ status, className }: { status: AnyStatus; className?: string }) {
  const s = STATUS_STYLE[status]
  return (
    <span className={cx('inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[0.7rem] font-medium uppercase tracking-[0.08em]', s.className, className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {s.label}
    </span>
  )
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  id?: string
}) {
  return (
    <section id={id} className={cx('adm-card', className)} aria-labelledby={title && id ? `${id}-title` : undefined}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-titanium-200 px-5 py-4">
          <div>
            <h2 id={id ? `${id}-title` : undefined} className="text-[0.95rem] font-semibold text-graphite-950">
              {title}
            </h2>
            {description ? <p className="adm-help mt-0.5 !text-[0.8rem]">{description}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cx('p-5', bodyClassName)}>{children}</div>
    </section>
  )
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-titanium-300 bg-white px-6 py-14 text-center">
      <p className="font-semibold text-graphite-950">{title}</p>
      {text ? <p className="mt-1 max-w-md text-sm text-titanium-600">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warning' | 'success' | 'danger'; title?: string; children: React.ReactNode }) {
  const styles = {
    info: 'border-[#c3d3ff] bg-blue-100/60 text-graphite-900',
    warning: 'border-[#f0d2a6] bg-[#fff8ec] text-graphite-900',
    success: 'border-[#b6dcc6] bg-[#eef8f2] text-graphite-900',
    danger: 'border-[#e9b8b2] bg-[#fdf2f1] text-graphite-900',
  }[tone]
  return (
    <div className={cx('border px-4 py-3 text-sm', styles)}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={cx(title && 'mt-0.5')}>{children}</div>
    </div>
  )
}

/** Small preview used in tables and pickers. */
export function MediaThumb({ url, kind, alt = '', size = 48 }: { url: string | null; kind?: 'image' | 'document'; alt?: string; size?: number }) {
  if (url && kind !== 'document') {
    return (
      <span className="relative block shrink-0 overflow-hidden bg-titanium-100" style={{ width: size, height: size }}>
        <Image src={url} alt={alt} fill sizes={`${size * 2}px`} quality={70} className="object-cover" />
      </span>
    )
  }
  const Icon = kind === 'document' ? FileIcon : ImageIcon
  return (
    <span className="flex shrink-0 items-center justify-center bg-titanium-100 text-titanium-500" style={{ width: size, height: size }}>
      <Icon size={Math.round(size / 2.4)} />
    </span>
  )
}

export function Pager({ page, pageCount, href }: { page: number; pageCount: number; href: (page: number) => string }) {
  if (pageCount <= 1) return null
  const pages: number[] = []
  for (let p = Math.max(1, page - 2); p <= Math.min(pageCount, page + 2); p++) pages.push(p)
  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-titanium-600">
        Page {page} of {pageCount}
      </p>
      <ul className="flex items-center gap-1">
        {page > 1 ? (
          <li>
            <Link href={href(page - 1)} className="adm-btn adm-btn-secondary adm-btn-sm">
              Previous
            </Link>
          </li>
        ) : null}
        {pages.map((p) => (
          <li key={p}>
            <Link
              href={href(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cx('adm-btn adm-btn-sm min-w-8', p === page ? 'adm-btn-dark' : 'adm-btn-secondary')}
            >
              {p}
            </Link>
          </li>
        ))}
        {page < pageCount ? (
          <li>
            <Link href={href(page + 1)} className="adm-btn adm-btn-secondary adm-btn-sm">
              Next
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}

/** Builds a query string from a record, dropping empty values. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || (k === 'page' && Number(v) <= 1)) continue
    sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export function MetricCard({ label, value, href, hint }: { label: string; value: number | string; href?: string; hint?: string }) {
  const body = (
    <>
      <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-titanium-600">{label}</p>
      <p className="type-wide mt-3 text-3xl font-semibold tabular-nums text-graphite-950">{value}</p>
      {hint ? <p className="mt-1 text-xs text-titanium-600">{hint}</p> : null}
    </>
  )
  if (!href) return <div className="adm-card p-5">{body}</div>
  return (
    <Link href={href} className="adm-card group block p-5 transition-colors hover:border-graphite-600">
      {body}
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
        View <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}

export function KeyValue({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-titanium-100 text-sm">
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[minmax(0,9rem)_1fr] gap-3 py-2.5 first:pt-0 last:pb-0">
          <dt className="text-titanium-600">{it.label}</dt>
          <dd className="min-w-0 break-words text-graphite-950">{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function FilterBar({ children, action, clearHref }: { children: React.ReactNode; action?: string; clearHref?: string }) {
  return (
    <form method="get" action={action} role="search" className="adm-card mb-5 flex flex-wrap items-end gap-3 p-4">
      {children}
      <button type="submit" className="adm-btn adm-btn-dark">
        Apply
      </button>
      {clearHref ? (
        <Link href={clearHref} className="adm-btn adm-btn-ghost">
          Clear
        </Link>
      ) : null}
    </form>
  )
}
