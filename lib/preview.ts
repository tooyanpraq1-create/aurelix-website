import 'server-only'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { can } from '@/lib/auth/permissions'
import { isLocale, type Locale } from '@/lib/i18n/config'

/** Draft previews require a signed-in user with content permission. Visitors are sent to the login page. */
export async function requirePreviewAccess(locale: string, path: string): Promise<Locale> {
  if (!isLocale(locale)) notFound()
  const user = await getSessionUser()
  if (!user || !can(user.role, 'content:manage')) redirect(`/admin/login?next=${encodeURIComponent(`/${locale}${path}`)}`)
  return locale
}

export const PREVIEW_METADATA: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'th' : 'en'
}
