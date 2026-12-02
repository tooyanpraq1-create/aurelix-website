import 'server-only'
import { redirect } from 'next/navigation'
import { getSessionUser, type SessionUser } from './session'
import { can, type Permission } from './permissions'

export class AuthError extends Error {
  constructor(
    public readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN',
    message?: string,
  ) {
    super(message ?? code)
  }
}

/**
 * For Server Actions and route handlers: throws if the caller is not signed in or lacks the permission.
 * This is the real authorisation boundary — hiding menu items in the UI is only cosmetic.
 */
export async function requireUser(permission?: Permission): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) throw new AuthError('UNAUTHENTICATED', 'You must be signed in.')
  if (permission && !can(user.role, permission)) throw new AuthError('FORBIDDEN', 'You do not have permission to perform this action.')
  return user
}

/** For admin pages: redirects to the login page, or to the 403 page when the role is insufficient. */
export async function requirePageUser(permission?: Permission): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect('/admin/login')
  if (permission && !can(user.role, permission)) redirect('/admin/forbidden')
  return user
}
