import type { PoolConfig } from 'pg'
import { databaseUrl, onVercel } from '@/lib/runtime-env'

type Env = Record<string, string | undefined>

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])
/** Connection-string parameters about TLS. They are removed and replaced by an explicit `ssl` option below. */
const TLS_PARAMS = ['sslmode', 'ssl', 'sslrootcert', 'sslcert', 'sslkey', 'uselibpqcompat']

function positiveInt(value: string | undefined, fallback: number) {
  const n = Number.parseInt(value ?? '', 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

/**
 * Pool settings for node-postgres, built from DATABASE_URL (or POSTGRES_URL).
 *
 * TLS follows libpq's `sslmode` semantics, which node-postgres 8 does not: there `require` silently means
 * `verify-full`, which fails against managed databases whose certificates come from their own CA (Supabase).
 *  - `disable`, or no sslmode for a local host: no TLS.
 *  - `require` / `prefer` / `allow`, or no sslmode for any other host: encrypted. The certificate is checked
 *    against DATABASE_SSL_CA when it is set (the provider's CA certificate, PEM), otherwise it is not checked.
 *  - `verify-ca`: encrypted, certificate must be signed by a trusted CA (system CAs or DATABASE_SSL_CA).
 *  - `verify-full`: as verify-ca, and the host name must match the certificate.
 */
export function poolConfig(env: Env = process.env): PoolConfig {
  const raw = databaseUrl(env)
  if (!raw) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and configure the database connection.')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('DATABASE_URL is not a valid connection URL (postgres://user:password@host:5432/database).')
  }

  const params = url.searchParams
  let sslmode = (params.get('sslmode') ?? '').trim().toLowerCase()
  const sslParam = (params.get('ssl') ?? '').trim().toLowerCase()
  if (!sslmode && sslParam) sslmode = sslParam === 'true' || sslParam === '1' ? 'require' : sslParam === 'false' || sslParam === '0' ? 'disable' : ''
  const hadTlsParams = TLS_PARAMS.some((p) => params.has(p))
  for (const p of TLS_PARAMS) params.delete(p)

  const socketDir = params.get('host')
  const local = !url.hostname || LOCAL_HOSTS.has(url.hostname) || url.hostname.endsWith('.localhost') || Boolean(socketDir?.startsWith('/'))
  const ca = env.DATABASE_SSL_CA?.trim() ? env.DATABASE_SSL_CA.trim().replace(/\\n/g, '\n') : undefined

  let ssl: PoolConfig['ssl']
  if (sslmode === 'disable' || (local && !['require', 'verify-ca', 'verify-full'].includes(sslmode))) {
    ssl = false
  } else if (sslmode === 'verify-full') {
    ssl = { rejectUnauthorized: true, ...(ca ? { ca } : {}) }
  } else if (sslmode === 'verify-ca' || ca) {
    ssl = { rejectUnauthorized: true, ...(ca ? { ca } : {}), checkServerIdentity: () => undefined }
  } else {
    ssl = { rejectUnauthorized: false }
  }

  const vercel = onVercel(env)
  return {
    // Only rebuild the string when something was removed, so every other part reaches the driver untouched.
    connectionString: hadTlsParams ? url.toString() : raw,
    ssl,
    // Every Vercel function instance has its own pool; keep them small and let idle connections go quickly.
    max: positiveInt(env.DATABASE_POOL_MAX, vercel ? 5 : 10),
    idleTimeoutMillis: vercel ? 5_000 : 10_000,
    connectionTimeoutMillis: 15_000,
  }
}
