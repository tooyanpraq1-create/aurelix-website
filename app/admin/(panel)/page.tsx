import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminPageHeader, Card, EmptyState, MetricCard, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { activityHref, dashboardData } from '@/lib/data/admin'
import { inquiryReference } from '@/lib/inquiry-reference'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const user = await requirePageUser()
  const d = await dashboardData()
  return (
    <>
      <AdminPageHeader
        eyebrow="Dashboard"
        title={`Welcome, ${user.name}`}
        description="Live figures from the website database. Everything you publish here appears on the public website immediately."
        actions={
          <>
            <Link href="/admin/products/new" className="adm-btn adm-btn-secondary">
              New product
            </Link>
            <Link href="/admin/news/new" className="adm-btn adm-btn-secondary">
              New article
            </Link>
          </>
        }
      />

      <section aria-labelledby="m-title">
        <h2 id="m-title" className="sr-only">
          Key figures
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Products · total" value={d.productStats.total} href="/admin/products" hint={`${d.productStats.archived} archived · ${d.productStats.unpublished} unpublished`} />
          <MetricCard label="Products · published" value={d.productStats.published} href="/admin/products?status=published" />
          <MetricCard label="Products · draft" value={d.productStats.draft} href="/admin/products?status=draft" />
          <MetricCard label="New inquiries" value={d.inquiryStats.new} href="/admin/inquiries?status=new" hint={`${d.inquiryStats.total} received in total`} />
          <MetricCard label="Articles · published" value={d.articleStats.published} href="/admin/news?status=published" hint={`${d.articleStats.draft} draft`} />
          <MetricCard label="Projects · published" value={d.projectStats.published} href="/admin/projects" hint={`${d.projectStats.total} in total`} />
          <MetricCard label="Categories · published" value={d.categoryStats.published} href="/admin/categories" hint={`${d.categoryStats.total} in total`} />
          <MetricCard label="Media files" value={d.mediaCount} href="/admin/media" />
        </div>
      </section>

      {d.pagesWithChanges.length ? (
        <div className="mt-6 border border-[#f0d2a6] bg-[#fff8ec] px-5 py-4 text-sm">
          <p className="font-semibold">Pages with saved changes that are not published yet</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {d.pagesWithChanges.map((p) => (
              <li key={p.key}>
                <Link href={`/admin/pages/${p.key}`} className="adm-link font-medium">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card
          id="recent-inquiries"
          title="Latest inquiries"
          actions={
            <Link href="/admin/inquiries" className="adm-link text-sm font-semibold">
              Inbox
            </Link>
          }
          bodyClassName="p-0"
        >
          {d.recentInquiries.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No inquiries yet" text="Messages sent through the website contact and product forms appear here." />
            </div>
          ) : (
            <ul className="divide-y divide-titanium-100">
              {d.recentInquiries.map((q) => (
                <li key={q.id}>
                  <Link href={`/admin/inquiries/${q.id}`} className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-titanium-50">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {q.name}
                        {q.company ? <span className="font-normal text-titanium-600"> · {q.company}</span> : null}
                      </span>
                      <span className="block truncate text-[0.82rem] text-titanium-600">{q.subject || q.product || (q.type === 'product' ? 'Product inquiry' : 'General inquiry')}</span>
                      <span className="block font-mono text-[0.7rem] text-titanium-600">
                        {inquiryReference(q.id)} · {formatDateTime(q.at)}
                      </span>
                    </span>
                    <StatusBadge status={q.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card id="recent-activity" title="Recent changes" description="Who changed what, newest first." bodyClassName="p-0">
          {d.recentActivity.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No changes recorded yet" text="Edits, publishing and settings changes made in the CMS appear here." />
            </div>
          ) : (
            <ul className="divide-y divide-titanium-100">
              {d.recentActivity.map((a) => {
                const href = activityHref(a.entityType, a.entityId, a.label)
                const label = a.entityType === 'page' ? (a.label.split(' · ')[1] ?? a.label) : a.label
                return (
                  <li key={a.id} className="px-5 py-3 text-sm">
                    <p>
                      <span className="font-semibold">{a.user ?? 'System'}</span> {a.action} <span className="text-titanium-600">{a.entityType}</span>{' '}
                      {href ? (
                        <Link href={href} className="adm-link font-medium">
                          {label}
                        </Link>
                      ) : (
                        <span className="font-medium">{label}</span>
                      )}
                    </p>
                    <p className="font-mono text-[0.7rem] text-titanium-600">{formatDateTime(a.at)}</p>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
