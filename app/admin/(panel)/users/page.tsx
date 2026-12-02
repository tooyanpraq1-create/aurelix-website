import type { Metadata } from 'next'
import Link from 'next/link'
import { asc } from 'drizzle-orm'
import { AdminPageHeader } from '@/components/admin/ui'
import { PlusIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { cx, formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Users' }

export default async function UsersPage() {
  const me = await requirePageUser('users:manage')
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive, lastLoginAt: users.lastLoginAt, createdAt: users.createdAt })
    .from(users)
    .orderBy(asc(users.name))
  return (
    <>
      <AdminPageHeader
        title="Users"
        description="Accounts that can sign in to the admin. There is no public registration — administrators create accounts here."
        actions={
          <Link href="/admin/users/new" className="adm-btn adm-btn-primary">
            <PlusIcon size={16} /> New user
          </Link>
        }
      />
      <div className="adm-card relative overflow-x-auto">
        <table className="adm-table min-w-[44rem]">
          <caption className="sr-only">Admin users</caption>
          <thead>
            <tr>
              <th scope="col">User</th>
              <th scope="col">Role</th>
              <th scope="col">Status</th>
              <th scope="col">Last sign-in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className={cx(!u.isActive && 'text-titanium-600')}>
                <td>
                  <Link href={`/admin/users/${u.id}`} className="adm-link font-semibold text-graphite-950">
                    {u.name}
                  </Link>
                  {u.id === me.id ? <span className="ml-2 font-mono text-[0.6875rem] uppercase text-titanium-600">(you)</span> : null}
                  <p className="text-[0.8rem] text-titanium-600">{u.email}</p>
                </td>
                <td className="capitalize">{u.role === 'admin' ? 'Administrator' : 'Editor'}</td>
                <td>{u.isActive ? <span className="text-signal-green">Active</span> : <span className="text-signal-amber">Deactivated</span>}</td>
                <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 max-w-3xl text-sm text-titanium-600">
        <p>
          <strong className="text-graphite-900">Editors</strong> manage pages, products, categories, news, projects, media, navigation and inquiries. <strong className="text-graphite-900">Administrators</strong> can also manage users, site settings and see the full activity log. Permissions are checked on the server for every action.
        </p>
      </div>
    </>
  )
}
