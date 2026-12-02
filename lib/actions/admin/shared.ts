import 'server-only'
import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import { AuthError, requireUser } from '@/lib/auth/guard'
import type { Permission } from '@/lib/auth/permissions'
import type { SessionUser } from '@/lib/auth/session'
import { UploadError } from '@/lib/storage'

/** Result returned by every admin Server Action. Field errors use dotted paths, e.g. "specs.2.labelEn". */
export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string; errors?: Record<string, string>; code?: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'CONFLICT' | 'INVALID' | 'ERROR' }

export type ActionFailure = Extract<ActionResult, { ok: false }>

export function fail(message: string, errors?: Record<string, string>, code: 'CONFLICT' | 'INVALID' | 'ERROR' = 'INVALID'): ActionFailure {
  return { ok: false, message, errors, code }
}

/** Unique constraint name → [field, message]. Pre-checks give friendly messages; this catches races. */
const UNIQUE_MESSAGES: Record<string, [string, string]> = {
  products_sku_unique: ['sku', 'This SKU is already used by another product.'],
  products_slug_unique: ['slug', 'This URL slug is already used by another product.'],
  product_categories_slug_unique: ['slug', 'This URL slug is already used by another category.'],
  articles_slug_unique: ['slug', 'This URL slug is already used by another article.'],
  article_categories_slug_unique: ['slug', 'This URL slug is already used by another news category.'],
  projects_slug_unique: ['slug', 'This URL slug is already used by another project.'],
  users_email_unique: ['email', 'A user with this email address already exists.'],
}

function pgError(err: unknown): { code?: string; constraint?: string } | null {
  let e: unknown = err
  for (let i = 0; i < 3 && e; i++) {
    const candidate = e as { code?: unknown; constraint?: unknown; cause?: unknown }
    if (typeof candidate.code === 'string' && /^[0-9A-Z]{5}$/.test(candidate.code)) {
      return { code: candidate.code, constraint: typeof candidate.constraint === 'string' ? candidate.constraint : undefined }
    }
    e = candidate.cause
  }
  return null
}

/**
 * Wraps an admin Server Action:
 *  1. re-validates the session and the permission on the server (the real authorisation boundary),
 *  2. converts expected failures (validation, uniqueness, foreign keys, uploads) into readable messages,
 *  3. never leaks stack traces or SQL to the browser.
 */
export async function runAction<T>(permission: Permission, fn: (user: SessionUser) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  let user: SessionUser
  try {
    user = await requireUser(permission)
  } catch (err) {
    if (err instanceof AuthError) {
      return err.code === 'UNAUTHENTICATED'
        ? { ok: false, code: 'UNAUTHENTICATED', message: 'Your session has ended. Sign in again to continue — your changes were not saved.' }
        : { ok: false, code: 'FORBIDDEN', message: 'Your account does not have permission to do this.' }
    }
    throw err
  }
  try {
    return await fn(user)
  } catch (err) {
    unstable_rethrow(err)
    if (err instanceof UploadError) return { ok: false, code: 'INVALID', message: err.message }
    const pg = pgError(err)
    if (pg?.code === '23505') {
      const hit = pg.constraint ? UNIQUE_MESSAGES[pg.constraint] : undefined
      return { ok: false, code: 'CONFLICT', message: hit?.[1] ?? 'This value is already in use.', errors: hit ? { [hit[0]]: hit[1] } : undefined }
    }
    if (pg?.code === '23503') {
      return { ok: false, code: 'CONFLICT', message: 'This item is still referenced by other content, so the change was not made.' }
    }
    console.error('[admin action] unexpected error', err)
    return { ok: false, code: 'ERROR', message: 'Something went wrong on the server. Nothing was changed — please try again.' }
  }
}

/**
 * Public pages are statically cached; every content change invalidates them so the website shows
 * the new state on the next request (single source of truth = the database).
 */
export function revalidatePublic() {
  revalidatePath('/', 'layout')
  revalidatePath('/sitemap.xml')
}

/** Intent buttons used by content editors. */
export const INTENTS = ['save', 'publish', 'unpublish', 'archive', 'draft'] as const
export type Intent = (typeof INTENTS)[number]

export function statusForIntent(intent: Intent, current: 'draft' | 'published' | 'unpublished' | 'archived' | null) {
  switch (intent) {
    case 'publish':
      return 'published' as const
    case 'unpublish':
      return 'unpublished' as const
    case 'archive':
      return 'archived' as const
    case 'draft':
      return 'draft' as const
    default:
      return current ?? ('draft' as const)
  }
}

export function intentMessage(intent: Intent, label: string) {
  switch (intent) {
    case 'publish':
      return `${label} is published and visible on the website.`
    case 'unpublish':
      return `${label} is unpublished and no longer visible on the website.`
    case 'archive':
      return `${label} is archived.`
    case 'draft':
      return `${label} was moved back to draft.`
    default:
      return `${label} was saved.`
  }
}
