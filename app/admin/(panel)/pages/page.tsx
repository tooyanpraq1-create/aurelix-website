import type { Metadata } from 'next'
import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'
import { AdminPageHeader, StatusBadge } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { pages, users } from '@/lib/db/schema'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Pages' }

export default async function PagesAdminPage() {
  await requirePageUser('content:manage')
  const rows = await db
    .select({ key: pages.key, path: pages.path, title: pages.titleEn, status: pages.status, changes: pages.hasUnpublishedChanges, updatedAt: pages.updatedAt, publishedAt: pages.publishedAt, by: users.name })
    .from(pages)
    .leftJoin(users, eq(users.id, pages.updatedBy))
    .orderBy(asc(pages.path))
  return (
    <>
      <AdminPageHeader
        title="Pages"
        description="Fixed website pages built from predefined sections. Products, news and projects have their own sections in the menu."
      />
      <div className="adm-card relative overflow-x-auto">
        <table className="adm-table min-w-[46rem]">
          <caption className="sr-only">Website pages</caption>
          <thead>
            <tr>
              <th scope="col">Page</th>
              <th scope="col">Status</th>
              <th scope="col">Last published</th>
              <th scope="col">Last saved</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.key}>
                <td>
                  <Link href={`/admin/pages/${p.key}`} className="adm-link font-semibold text-graphite-950">
                    {p.title}
                  </Link>
                  <p className="font-mono text-[0.7rem] text-titanium-600">{p.path}</p>
                </td>
                <td>
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={p.status} />
                    {p.changes ? <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-signal-amber">Unpublished changes</span> : null}
                  </span>
                </td>
                <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{p.publishedAt ? formatDateTime(p.publishedAt) : '—'}</td>
                <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">
                  {formatDateTime(p.updatedAt)}
                  {p.by ? <span className="block">{p.by}</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
