import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { ChangeOwnPasswordForm } from '@/components/admin/editors/user-forms'
import { AdminPageHeader, Card, KeyValue } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'My account' }

export default async function AccountPage() {
  const me = await requirePageUser()
  const [u] = await db.select().from(users).where(eq(users.id, me.id)).limit(1)
  return (
    <>
      <AdminPageHeader title="My account" />
      <div className="grid grid-cols-1 max-w-5xl gap-6 lg:grid-cols-2">
        <Card title="Change password">
          <ChangeOwnPasswordForm />
        </Card>
        <Card title="Your account">
          <KeyValue
            items={[
              { label: 'Name', value: me.name },
              { label: 'Email', value: me.email },
              { label: 'Role', value: me.role === 'admin' ? 'Administrator' : 'Editor' },
              { label: 'Last sign-in', value: u?.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—' },
              { label: 'Password changed', value: u?.passwordChangedAt ? formatDateTime(u.passwordChangedAt) : '—' },
            ]}
          />
          <p className="adm-help mt-4">Sessions end after 2 hours without activity and after 12 hours at the latest.</p>
        </Card>
      </div>
    </>
  )
}
