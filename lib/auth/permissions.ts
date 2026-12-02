export type Role = 'admin' | 'editor'

/**
 * Permission model. Editors manage website content; only administrators manage users and site settings.
 * This map is enforced on the server in every Server Action / route handler via requireUser(permission).
 */
export const PERMISSIONS = {
  'content:manage': ['admin', 'editor'],
  'media:manage': ['admin', 'editor'],
  'navigation:manage': ['admin', 'editor'],
  'inquiries:manage': ['admin', 'editor'],
  'inquiries:delete': ['admin'],
  'settings:manage': ['admin'],
  'users:manage': ['admin'],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof PERMISSIONS

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false
  return (PERMISSIONS[permission] as readonly Role[]).includes(role)
}
