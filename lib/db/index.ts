import 'server-only'
import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { onVercel } from '@/lib/runtime-env'
import { poolConfig } from './connection'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { __aurelixPool?: Pool }

function createPool() {
  const pool = new Pool(poolConfig())
  // On Vercel, close idle connections before a function instance is suspended, so none are left half-open.
  if (onVercel()) attachDatabasePool(pool)
  return pool
}

// Reuse one pool across hot reloads in development.
const pool = globalForDb.__aurelixPool ?? createPool()
if (process.env.NODE_ENV !== 'production') globalForDb.__aurelixPool = pool

export const db = drizzle(pool, { schema })
export { schema }
export type DB = typeof db

/** Closes the connection pool. Only for CLI scripts (migrate, seed, create-admin). */
export async function closeDb() {
  await pool.end()
  globalForDb.__aurelixPool = undefined
}
