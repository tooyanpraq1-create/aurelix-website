import { NextResponse, type NextRequest } from 'next/server'
import { getSettings } from '@/lib/data/public'

/** Receives locale-less public URLs (rewritten by proxy.ts) and redirects to the default language. */
export async function GET(request: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params
  const settings = await getSettings()
  const rest = path.map((p) => encodeURIComponent(decodeURIComponent(p))).join('/')
  const target = new URL(`/${settings.defaultLocale}${rest ? `/${rest}` : ''}`, request.url)
  target.search = request.nextUrl.search
  return NextResponse.redirect(target, 307)
}

export const dynamic = 'force-dynamic'
