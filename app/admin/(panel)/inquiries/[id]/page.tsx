import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { InquiryDelete, InquiryNoteForm, InquiryStatusControls, MarkReadOnView } from '@/components/admin/editors/inquiry-controls'
import { AdminPageHeader, Card, KeyValue, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { db } from '@/lib/db'
import { inquiries, inquiryNotes, products, users } from '@/lib/db/schema'
import { inquiryReference } from '@/lib/inquiry-reference'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Inquiry' }
const DEPARTMENT_LABEL: Record<string, string> = { general: 'General', sales: 'Sales', engineering: 'Engineering', quality: 'Quality', media: 'Media' }

export default async function InquiryDetailPage({ params }: PageProps<'/admin/inquiries/[id]'>) {
  const user = await requirePageUser('inquiries:manage')
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [r] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1)
  if (!r) notFound()
  const [notes, product] = await Promise.all([
    db.select({ id: inquiryNotes.id, body: inquiryNotes.body, at: inquiryNotes.createdAt, author: users.name }).from(inquiryNotes).leftJoin(users, eq(users.id, inquiryNotes.authorId)).where(eq(inquiryNotes.inquiryId, id)).orderBy(asc(inquiryNotes.createdAt)),
    r.productId ? db.select({ id: products.id, name: products.nameEn, sku: products.sku }).from(products).where(eq(products.id, r.productId)).limit(1) : Promise.resolve([]),
  ])
  const ref = inquiryReference(r.id)
  return (
    <>
      <MarkReadOnView id={r.id} isNew={r.status === 'new'} />
      <AdminPageHeader
        eyebrow={`${r.type === 'product' ? 'Product inquiry' : 'General inquiry'} · ${formatDateTime(r.createdAt)}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{ref}</span>
            <StatusBadge status={r.status} />
          </span>
        }
        back={{ href: '/admin/inquiries', label: 'All inquiries' }}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title={r.subject || (r.type === 'product' ? `About ${r.productReference}` : 'Message')}>
            <p className="whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed" lang={r.locale}>
              {r.message}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-titanium-200 pt-4">
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.subject || ref} [${ref}]`)}`} className="adm-btn adm-btn-primary adm-btn-sm">
                Reply by email
              </a>
              {r.phone ? (
                <a href={`tel:${r.phone.replace(/[^+0-9]/g, '')}`} className="adm-btn adm-btn-secondary adm-btn-sm">
                  Call {r.phone}
                </a>
              ) : null}
            </div>
          </Card>
          <Card title="Contact details">
            <KeyValue
              items={[
                { label: 'Name', value: r.name },
                { label: 'Company', value: r.company || '—' },
                { label: 'Email', value: <a href={`mailto:${r.email}`} className="adm-link break-all">{r.email}</a> },
                { label: 'Phone', value: r.phone || '—' },
                { label: 'Country', value: r.country || '—' },
                { label: 'Department', value: DEPARTMENT_LABEL[r.department] ?? r.department },
                ...(r.type === 'product'
                  ? [
                      {
                        label: 'Product',
                        value: product[0] ? (
                          <Link href={`/admin/products/${product[0].id}`} className="adm-link">
                            {product[0].sku} — {product[0].name}
                          </Link>
                        ) : (
                          <span>{r.productReference} <span className="text-titanium-600">(product no longer exists)</span></span>
                        ),
                      },
                    ]
                  : []),
                { label: 'Language', value: r.locale === 'th' ? 'Thai' : 'English' },
                { label: 'Sent from', value: r.sourcePath ? <span className="font-mono text-[0.8rem]">{r.sourcePath}</span> : '—' },
                { label: 'Consent', value: r.consent ? 'Agreed to the privacy notice when sending' : 'No' },
              ]}
            />
          </Card>
          <Card title="Internal notes" description={`${notes.length} note${notes.length === 1 ? '' : 's'}`}>
            {notes.length ? (
              <ol className="mb-5 space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="border-l-2 border-titanium-300 pl-3">
                    <p className="whitespace-pre-wrap text-sm">{n.body}</p>
                    <p className="mt-1 font-mono text-[0.7rem] text-titanium-600">
                      {n.author ?? 'Deleted user'} · {formatDateTime(n.at)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : null}
            <InquiryNoteForm id={r.id} />
          </Card>
        </div>
        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card title="Status">
            <InquiryStatusControls id={r.id} status={r.status} />
          </Card>
          <Card title="Timeline">
            <KeyValue
              items={[
                { label: 'Received', value: formatDateTime(r.createdAt) },
                { label: 'First read', value: r.readAt ? formatDateTime(r.readAt) : 'Not yet' },
                { label: 'Closed', value: r.closedAt ? formatDateTime(r.closedAt) : '—' },
                { label: 'Last change', value: formatDateTime(r.updatedAt) },
              ]}
            />
          </Card>
          {can(user.role, 'inquiries:delete') ? (
            <Card title="Delete">
              <InquiryDelete id={r.id} />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  )
}
