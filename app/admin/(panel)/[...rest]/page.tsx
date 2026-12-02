import { notFound } from 'next/navigation'
import { requirePageUser } from '@/lib/auth/guard'

/** Unknown admin URLs: signed-in users get the admin "not found" page, everyone else the login page. */
export default async function AdminCatchAll() {
  await requirePageUser()
  notFound()
}
