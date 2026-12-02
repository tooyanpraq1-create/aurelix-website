import type { Metadata } from 'next'
import { CreateUserForm } from '@/components/admin/editors/user-forms'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'New user' }

export default async function NewUserPage() {
  await requirePageUser('users:manage')
  return (
    <>
      <AdminPageHeader title="New user" back={{ href: '/admin/users', label: 'All users' }} description="Give the new user their password through a separate channel and ask them to change it under “My account”." />
      <CreateUserForm />
    </>
  )
}
