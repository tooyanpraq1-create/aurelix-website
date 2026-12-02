import 'server-only'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { __aurelixPool?: Pool }

function createPool() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and configure the database connection.')
  }
  return new Pool({ connectionString, max: 10 })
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
