import type { NextConfig } from 'next'
import { cookieSecure, uploadLimits } from './lib/runtime-env'

const isProd = process.env.NODE_ENV === 'production'
/** HTTPS-only settings: COOKIE_SECURE=true, or running on Vercel (see lib/runtime-env.ts). */
const httpsOnly = cookieSecure()
/** Request size allowed for uploads: the largest accepted file plus room for the form encoding. */
const limits = uploadLimits()
const uploadBodyLimit = `${Math.ceil(Math.max(limits.imageBytes, limits.documentBytes) / (1024 * 1024)) + 2}mb` as const

/**
 * Content-Security-Policy.
 * 'unsafe-inline' for scripts is required by Next.js' inline bootstrap scripts unless every page is
 * rendered dynamically with a per-request nonce; we keep pages cacheable and rely on output encoding
 * (React) + sanitised Markdown rendering for XSS protection. All other sources are locked to 'self'.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd && httpsOnly ? ['upgrade-insecure-requests'] : []),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  ...(httpsOnly ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  reactStrictMode: true,
  serverExternalPackages: ['@node-rs/argon2', 'sharp', 'pg'],
  images: {
    // Media files are served by app/media/[...key]/route.ts. Keys are immutable (a replaced file gets a new key),
    // so optimised variants can be cached for a long time.
    localPatterns: [{ pathname: '/media/**', search: '' }],
    qualities: [70, 80],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [480, 640, 828, 1080, 1280, 1600, 1920, 2400],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 2678400,
  },
  experimental: {
    serverActions: {
      // Uploads go through Server Actions, one file per request (images ≤ 10 MB, documents ≤ 20 MB, or the
      // lower limit from lib/runtime-env.ts, e.g. 4 MB on Vercel). Validated again on the server.
      bodySizeLimit: uploadBodyLimit,
    },
    // proxy.ts buffers request bodies for matched routes (default 10 MB); allow document uploads through.
    proxyClientMaxBodySize: uploadBodyLimit,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/:locale/preview/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
    ]
  },
}

export default nextConfig
