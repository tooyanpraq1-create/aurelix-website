import type { Metadata } from 'next'
import Link from 'next/link'
import { and, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { AdminPageHeader, EmptyState, Notice, Pager, qs, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { inquiries } from '@/lib/db/schema'
import { inquiryReference } from '@/lib/inquiry-reference'
import { cx, formatDateTime, truncate } from '@/lib/utils'
import { DEPARTMENTS } from '@/lib/validation'

export const metadata: Metadata = { title: 'Inquiries' }
const PAGE_SIZE = 25
const DEPARTMENT_LABEL: Record<string, string> = { general: 'General', sales: 'Sales', engineering: 'Engineering', quality: 'Quality', media: 'Media' }

export default async function InquiriesPage({ searchParams }: PageProps<'/admin/inquiries'>) {
  await requirePageUser('inquiries:manage')
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : ''
  const status = sp.status === 'new' || sp.status === 'read' || sp.status === 'closed' ? sp.status : ''
  const type = sp.type === 'general' || sp.type === 'product' ? sp.type : ''
  const department = typeof sp.department === 'string' && (DEPARTMENTS as readonly string[]).includes(sp.department) ? sp.department : ''
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1))

  const conds: SQL[] = []
  if (q) {
    const ref = /^inq-?0*(\d{1,9})$/i.exec(q)
    const like = `%${q}%`
    const textMatch = or(ilike(inquiries.name, like), ilike(inquiries.email, like), ilike(inquiries.company, like), ilike(inquiries.subject, like), ilike(inquiries.message, like), ilike(inquiries.productReference, like))!
    conds.push(ref ? or(eq(inquiries.id, Number(ref[1])), textMatch)! : textMatch)
  }
  if (status) conds.push(eq(inquiries.status, status))
  if (type) conds.push(eq(inquiries.type, type))
  if (department) conds.push(eq(inquiries.department, department))
  const where = conds.length ? and(...conds) : undefined
  const [rows, [{ n: total }]] = await Promise.all([
    db.select().from(inquiries).where(where).orderBy(desc(inquiries.createdAt), desc(inquiries.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(inquiries).where(where),
  ])
  const filtered = Boolean(q || status || type || department)
  return (
    <>
      <AdminPageHeader title="Inquiries" description="Messages from the website contact form and product pages. Times are shown in Bangkok time (GMT+7)." />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The inquiry was deleted.</Notice>
        </div>
      ) : null}
      <form method="get" role="search" aria-label="Filter inquiries" className="adm-card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end">
        <div>
          <label htmlFor="i-q" className="adm-label mb-1.5">
            Search
          </label>
          <input id="i-q" name="q" type="search" defaultValue={q} placeholder="Name, email, company, text or INQ-000123" className="adm-input" />
        </div>
        <div>
          <label htmlFor="i-status" className="adm-label mb-1.5">
            Status
          </label>
          <select id="i-status" name="status" defaultValue={status} className="adm-input">
            <option value="">All</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div>
          <label htmlFor="i-type" className="adm-label mb-1.5">
            Type
          </label>
          <select id="i-type" name="type" defaultValue={type} className="adm-input">
            <option value="">All</option>
            <option value="general">General</option>
            <option value="product">Product</option>
          </select>
        </div>
        <div>
          <label htmlFor="i-dep" className="adm-label mb-1.5">
            Department
          </label>
          <select id="i-dep" name="department" defaultValue={department} className="adm-input">
            <option value="">All</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {DEPARTMENT_LABEL[d]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="adm-btn adm-btn-dark">
            Apply
          </button>
          {filtered ? (
            <Link href="/admin/inquiries" className="adm-btn adm-btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>
      <p className="mb-3 text-sm text-titanium-600" role="status">
        {total} inquir{total === 1 ? 'y' : 'ies'}
      </p>
      {rows.length === 0 ? (
        <EmptyState title={filtered ? 'No inquiries match these filters' : 'No inquiries yet'} text={filtered ? undefined : 'Messages sent through the website forms will appear here.'} />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[52rem]">
            <caption className="sr-only">Inquiries, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Received</th>
                <th scope="col">From</th>
                <th scope="col">Subject</th>
                <th scope="col">Department</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={cx(r.status === 'new' && 'bg-blue-100/30')}>
                  <td className="whitespace-nowrap">
                    <Link href={`/admin/inquiries/${r.id}`} className="adm-link font-mono text-[0.78rem] font-semibold">
                      {inquiryReference(r.id)}
                    </Link>
                    <span className="block text-[0.78rem] text-titanium-600">{formatDateTime(r.createdAt)}</span>
                  </td>
                  <td className="max-w-[14rem]">
                    <span className={cx('block truncate', r.status === 'new' && 'font-semibold')}>{r.name}</span>
                    <span className="block truncate text-[0.78rem] text-titanium-600">{[r.company, r.email].filter(Boolean).join(' · ')}</span>
                  </td>
                  <td className="max-w-[22rem]">
                    <Link href={`/admin/inquiries/${r.id}`} className={cx('block truncate hover:underline', r.status === 'new' && 'font-semibold')}>
                      {r.subject || (r.type === 'product' ? `Product inquiry: ${r.productReference}` : truncate(r.message, 80))}
                    </Link>
                    {r.type === 'product' ? <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-blue-700">Product · {r.productReference.split(' — ')[0]}</span> : null}
                  </td>
                  <td>{DEPARTMENT_LABEL[r.department] ?? r.department}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))} href={(p) => `/admin/inquiries${qs({ q, status, type, department, page: p })}`} />
    </>
  )
}
