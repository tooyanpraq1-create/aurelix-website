import type { Metadata } from 'next'
import Link from 'next/link'
import { and, asc, count, desc, eq, type SQL } from 'drizzle-orm'
import { AdminPageHeader, EmptyState, Pager, qs } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { activityHref } from '@/lib/data/admin'
import { db } from '@/lib/db'
import { activityLog, users } from '@/lib/db/schema'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Activity log' }
const PAGE_SIZE = 50
const TYPES = ['page', 'product', 'category', 'article', 'news category', 'project', 'media', 'navigation', 'inquiry', 'settings', 'user'] as const

export default async function ActivityPage({ searchParams }: PageProps<'/admin/activity'>) {
  await requirePageUser('settings:manage')
  const sp = await searchParams
  const type = typeof sp.type === 'string' && (TYPES as readonly string[]).includes(sp.type) ? sp.type : ''
  const userId = typeof sp.user === 'string' && /^\d+$/.test(sp.user) ? Number(sp.user) : 0
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1))
  const conds: SQL[] = []
  if (type) conds.push(eq(activityLog.entityType, type))
  if (userId) conds.push(eq(activityLog.userId, userId))
  const where = conds.length ? and(...conds) : undefined
  const [rows, [{ n: total }], people] = await Promise.all([
    db
      .select({ id: activityLog.id, action: activityLog.action, entityType: activityLog.entityType, entityId: activityLog.entityId, label: activityLog.entityLabel, at: activityLog.createdAt, user: users.name })
      .from(activityLog)
      .leftJoin(users, eq(users.id, activityLog.userId))
      .where(where)
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(activityLog).where(where),
    db.select({ id: users.id, name: users.name }).from(users).orderBy(asc(users.name)),
  ])
  return (
    <>
      <AdminPageHeader title="Activity log" description="Every change made in the admin, plus sign-ins. Administrators only. Times in Bangkok time (GMT+7)." />
      <form method="get" className="adm-card mb-5 flex flex-wrap items-end gap-3 p-4" aria-label="Filter activity">
        <div>
          <label htmlFor="a-type" className="adm-label mb-1.5">
            Type
          </label>
          <select id="a-type" name="type" defaultValue={type} className="adm-input">
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t[0]!.toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="a-user" className="adm-label mb-1.5">
            User
          </label>
          <select id="a-user" name="user" defaultValue={userId ? String(userId) : ''} className="adm-input">
            <option value="">All users</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="adm-btn adm-btn-dark">
          Apply
        </button>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="Nothing recorded for these filters" />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[40rem]">
            <caption className="sr-only">Activity, newest first</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const href = activityHref(a.entityType, a.entityId, a.label)
                const label = a.entityType === 'page' ? (a.label.split(' · ')[1] ?? a.label) : a.label
                return (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap font-mono text-[0.75rem] text-titanium-600">{formatDateTime(a.at)}</td>
                    <td className="whitespace-nowrap">{a.user ?? 'Deleted user'}</td>
                    <td>
                      {a.action} <span className="text-titanium-600">{a.entityType}</span>{' '}
                      {href ? (
                        <Link href={href} className="adm-link font-medium">
                          {label}
                        </Link>
                      ) : (
                        <span className="font-medium">{label}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))} href={(p) => `/admin/activity${qs({ type, user: userId || '', page: p })}`} />
    </>
  )
}
