/**
 * Settings that depend on where the application runs.
 *
 * A self-hosted server (see docs/03-installation.md) sets everything explicitly in `.env`. On Vercel
 * (`VERCEL` is set by the platform) the defaults below make the site work without extra variables:
 * HTTPS cookies, the production address for canonical URLs, uploaded files kept in the database
 * (functions have no persistent disk) and uploads that fit the platform's request size limit.
 *
 * This module is also imported by next.config.ts and the CLI scripts, so it must not import server-only code.
 */
type Env = Record<string, string | undefined>

const MB = 1024 * 1024

/** Largest accepted image and document when nothing smaller is configured. */
export const IMAGE_LIMIT_MAX = 10 * MB
export const DOCUMENT_LIMIT_MAX = 20 * MB
/** Vercel Functions accept request bodies up to 4.5 MB, so a single upload there is limited to 4 MB. */
export const VERCEL_UPLOAD_LIMIT = 4 * MB

export function onVercel(env: Env = process.env) {
  return Boolean(env.VERCEL)
}

/** PostgreSQL connection URL. POSTGRES_URL is the name used by Vercel's database integrations. */
export function databaseUrl(env: Env = process.env) {
  return env.DATABASE_URL?.trim() || env.POSTGRES_URL?.trim() || ''
}

/** Secure cookies, HSTS and upgrade-insecure-requests: COOKIE_SECURE, otherwise on for Vercel (always HTTPS). */
export function cookieSecure(env: Env = process.env) {
  if (env.COOKIE_SECURE === 'true') return true
  if (env.COOKIE_SECURE === 'false') return false
  return onVercel(env)
}

/** Public address without a trailing slash: SITE_URL, otherwise the Vercel production domain, otherwise localhost. */
export function siteUrlFromEnv(env: Env = process.env) {
  const explicit = env.SITE_URL?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  const vercelDomain = env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (vercelDomain) return `https://${vercelDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
  return 'http://localhost:3000'
}

export type MediaStorage = 'disk' | 'database'

/** Where uploaded files are kept: MEDIA_STORAGE, otherwise the database on Vercel and the disk elsewhere. */
export function mediaStorage(env: Env = process.env): MediaStorage {
  const value = env.MEDIA_STORAGE?.trim().toLowerCase()
  if (!value) return onVercel(env) ? 'database' : 'disk'
  if (value === 'disk' || value === 'database') return value
  throw new Error(`MEDIA_STORAGE must be "disk" or "database" (it is "${env.MEDIA_STORAGE}").`)
}

export type UploadLimits = { imageBytes: number; documentBytes: number }

/**
 * Maximum size of one uploaded file. UPLOAD_LIMIT_MB lowers (or, on Vercel, raises) the limit; images are never
 * larger than 10 MB and documents never larger than 20 MB.
 */
export function uploadLimits(env: Env = process.env): UploadLimits {
  let cap = onVercel(env) ? VERCEL_UPLOAD_LIMIT : Number.POSITIVE_INFINITY
  const raw = env.UPLOAD_LIMIT_MB?.trim()
  if (raw) {
    const mb = Number(raw)
    if (!Number.isFinite(mb) || mb <= 0) throw new Error(`UPLOAD_LIMIT_MB must be a positive number of megabytes (it is "${raw}").`)
    cap = Math.floor(mb * MB)
  }
  return { imageBytes: Math.min(IMAGE_LIMIT_MAX, cap), documentBytes: Math.min(DOCUMENT_LIMIT_MAX, cap) }
}

/** "4 MB", "10 MB", "2.5 MB", "512 KB" – used in help texts and error messages. */
export function formatLimit(bytes: number) {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${Number((bytes / MB).toFixed(1))} MB`
}
