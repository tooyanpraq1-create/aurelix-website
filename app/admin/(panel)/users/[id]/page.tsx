import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { and, count, eq, gt } from 'drizzle-orm'
import { EditUserForm, ResetPasswordForm } from '@/components/admin/editors/user-forms'
import { AdminPageHeader, Card, KeyValue, Notice } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Edit user' }

export default async function EditUserPage({ params, searchParams }: PageProps<'/admin/users/[id]'>) {
  const me = await requirePageUser('users:manage')
  const id = Number((await params).id)
  const sp = await searchParams
  if (!Number.isInteger(id) || id <= 0) notFound()
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!u) notFound()
  const [{ n: activeSessions }] = await db.select({ n: count() }).from(sessions).where(and(eq(sessions.userId, id), gt(sessions.expiresAt, new Date())))
  return (
    <>
      <AdminPageHeader eyebrow={u.role === 'admin' ? 'Administrator' : 'Editor'} title={u.name} description={u.email} back={{ href: '/admin/users', label: 'All users' }} />
      {sp.created ? (
        <div className="mb-5 max-w-3xl">
          <Notice tone="success" title="Account created">
            Share the password through a separate, secure channel. The user can change it under “My account” after signing in.
          </Notice>
        </div>
      ) : null}
      <div className="grid grid-cols-1 max-w-5xl gap-6 lg:grid-cols-2">
        <Card title="Account">
          <EditUserForm id={u.id} isSelf={u.id === me.id} initial={{ name: u.name, role: u.role, isActive: u.isActive }} />
        </Card>
        <div className="space-y-6">
          <Card title="Set a new password" description="Signs the user out everywhere.">
            <ResetPasswordForm id={u.id} />
          </Card>
          <Card title="Information">
            <KeyValue
              items={[
                { label: 'Email', value: u.email },
                { label: 'Created', value: formatDateTime(u.createdAt) },
                { label: 'Last sign-in', value: u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never' },
                { label: 'Password changed', value: u.passwordChangedAt ? formatDateTime(u.passwordChangedAt) : '—' },
                { label: 'Active sessions', value: String(activeSessions) },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  )
}
