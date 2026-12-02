import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth/constants'

const LOCALES = new Set(['en', 'th'])

/**
 * 1. Public URLs without a language prefix ("/", "/products") are handed to /lang-redirect,
 *    which sends the visitor to the default language stored in Site settings.
 * 2. Admin pages without a session cookie are redirected to the login page early.
 *    This is only an optimisation: every admin page, Server Action and route handler
 *    re-validates the session and role on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const first = pathname.split('/')[1] ?? ''

  if (first === 'admin') {
    const isPublicAdminPath = pathname === '/admin/login'
    if (!isPublicAdminPath && !request.cookies.has(SESSION_COOKIE)) {
      const url = new URL('/admin/login', request.url)
      if (pathname !== '/admin') url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  if (LOCALES.has(first) || first === 'lang-redirect') return NextResponse.next()

  const target = new URL(`/lang-redirect${pathname === '/' ? '' : pathname}`, request.url)
  target.search = search
  return NextResponse.rewrite(target)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|media/|api/|favicon\\.ico|icon\\.png|apple-icon\\.png|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|txt|xml|webmanifest)$).*)',
  ],
}
