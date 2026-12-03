import { describe, expect, it } from 'vitest'
import { poolConfig } from '@/lib/db/connection'
import { cookieSecure, databaseUrl, formatLimit, mediaStorage, siteUrlFromEnv, uploadLimits } from '@/lib/runtime-env'

const MB = 1024 * 1024

describe('runtime settings', () => {
  it('keeps the self-hosted defaults when nothing is configured', () => {
    expect(cookieSecure({})).toBe(false)
    expect(siteUrlFromEnv({})).toBe('http://localhost:3000')
    expect(mediaStorage({})).toBe('disk')
    expect(uploadLimits({})).toEqual({ imageBytes: 10 * MB, documentBytes: 20 * MB })
  })

  it('works on Vercel without extra variables', () => {
    const env = { VERCEL: '1', VERCEL_PROJECT_PRODUCTION_URL: 'aurelix-website.vercel.app' }
    expect(cookieSecure(env)).toBe(true)
    expect(siteUrlFromEnv(env)).toBe('https://aurelix-website.vercel.app')
    expect(mediaStorage(env)).toBe('database')
    // Vercel Functions accept at most 4.5 MB per request.
    expect(uploadLimits(env)).toEqual({ imageBytes: 4 * MB, documentBytes: 4 * MB })
  })

  it('lets explicit settings win', () => {
    const env = { VERCEL: '1', COOKIE_SECURE: 'false', SITE_URL: 'https://www.example.com/', MEDIA_STORAGE: 'disk', UPLOAD_LIMIT_MB: '15' }
    expect(cookieSecure(env)).toBe(false)
    expect(siteUrlFromEnv(env)).toBe('https://www.example.com')
    expect(mediaStorage(env)).toBe('disk')
    // Never above the absolute maximum per kind.
    expect(uploadLimits(env)).toEqual({ imageBytes: 10 * MB, documentBytes: 15 * MB })
    expect(uploadLimits({ UPLOAD_LIMIT_MB: '2.5' })).toEqual({ imageBytes: 2.5 * MB, documentBytes: 2.5 * MB })
  })

  it('refuses invalid values instead of guessing', () => {
    expect(() => mediaStorage({ MEDIA_STORAGE: 's3' })).toThrow(/MEDIA_STORAGE/)
    expect(() => uploadLimits({ UPLOAD_LIMIT_MB: 'ten' })).toThrow(/UPLOAD_LIMIT_MB/)
    expect(() => uploadLimits({ UPLOAD_LIMIT_MB: '0' })).toThrow(/UPLOAD_LIMIT_MB/)
  })

  it('accepts the database URL under the name Vercel integrations use', () => {
    expect(databaseUrl({ POSTGRES_URL: 'postgres://a@b/c' })).toBe('postgres://a@b/c')
    expect(databaseUrl({ DATABASE_URL: 'postgres://x@y/z', POSTGRES_URL: 'postgres://a@b/c' })).toBe('postgres://x@y/z')
  })

  it('formats limits for messages', () => {
    expect(formatLimit(4 * MB)).toBe('4 MB')
    expect(formatLimit(10 * MB)).toBe('10 MB')
    expect(formatLimit(2.5 * MB)).toBe('2.5 MB')
    expect(formatLimit(MB / 2)).toBe('512 KB')
  })
})

describe('database connection settings', () => {
  const supabase = 'postgresql://postgres.abcdefghijklmnopqrst:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres'

  it('connects to a local database without TLS', () => {
    const cfg = poolConfig({ DATABASE_URL: 'postgres://aurelix:pw@localhost:5432/aurelix' })
    expect(cfg.ssl).toBe(false)
    expect(cfg.connectionString).toBe('postgres://aurelix:pw@localhost:5432/aurelix')
    expect(cfg.max).toBe(10)
  })

  it('always encrypts connections to a remote database', () => {
    const cfg = poolConfig({ DATABASE_URL: supabase })
    expect(cfg.ssl).toEqual({ rejectUnauthorized: false })
    expect(cfg.connectionString).toBe(supabase)
  })

  it('treats sslmode=require like libpq does instead of failing on the provider certificate', () => {
    const cfg = poolConfig({ POSTGRES_URL: `${supabase}?sslmode=require&supa=base-pooler.x` })
    expect(cfg.ssl).toEqual({ rejectUnauthorized: false })
    // The TLS parameters are removed so they cannot override the explicit setting; others are kept.
    expect(cfg.connectionString).not.toContain('sslmode')
    expect(cfg.connectionString).toContain('supa=base-pooler.x')
  })

  it('verifies the certificate when a CA certificate or a verify mode is given', () => {
    const ca = '-----BEGIN CERTIFICATE-----\\nMIIB\\n-----END CERTIFICATE-----'
    const withCa = poolConfig({ DATABASE_URL: supabase, DATABASE_SSL_CA: ca }).ssl as { rejectUnauthorized: boolean; ca: string }
    expect(withCa.rejectUnauthorized).toBe(true)
    expect(withCa.ca).toContain('\nMIIB\n')
    const full = poolConfig({ DATABASE_URL: `${supabase}?sslmode=verify-full` }).ssl as { rejectUnauthorized: boolean; checkServerIdentity?: unknown }
    expect(full.rejectUnauthorized).toBe(true)
    expect(full.checkServerIdentity).toBeUndefined()
    expect(poolConfig({ DATABASE_URL: `${supabase}?sslmode=disable` }).ssl).toBe(false)
  })

  it('keeps pools small on Vercel', () => {
    expect(poolConfig({ DATABASE_URL: supabase, VERCEL: '1' }).max).toBe(5)
    expect(poolConfig({ DATABASE_URL: supabase, DATABASE_POOL_MAX: '3' }).max).toBe(3)
  })

  it('explains a missing or malformed URL', () => {
    expect(() => poolConfig({})).toThrow(/DATABASE_URL is not set/)
    expect(() => poolConfig({ DATABASE_URL: 'not a url' })).toThrow(/not a valid connection URL/)
  })
})
