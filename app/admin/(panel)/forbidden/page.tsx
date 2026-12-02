import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'No access' }

export default async function ForbiddenPage() {
  const user = await requirePageUser()
  return (
    <>
      <AdminPageHeader eyebrow="403" title="You don’t have access to this page" />
      <div className="adm-card max-w-2xl p-6 text-[0.95rem]">
        <p>
          Your account ({user.email}) has the <strong>{user.role}</strong> role. This area is limited to administrators — for example site settings and user accounts.
        </p>
        <p className="mt-3 text-titanium-600">If you need access, ask an administrator to change your role.</p>
        <Link href="/admin" className="adm-btn adm-btn-dark mt-6">
          Back to the dashboard
        </Link>
      </div>
    </>
  )
}
