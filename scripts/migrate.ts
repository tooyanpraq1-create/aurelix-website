/**
 * Applies pending SQL migrations from ./drizzle to DATABASE_URL. On Supabase it also closes the tables to the
 * Data API (see scripts/lib/supabase.ts).
 * Usage: npm run db:migrate
 */
import 'dotenv/config'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { closeDb, db } from '@/lib/db'
import { lockDownSupabaseApi } from './lib/supabase'

async function main() {
  await migrate(db, { migrationsFolder: 'drizzle' })
  if (await lockDownSupabaseApi(db)) console.log('  Supabase: tables closed to the public Data API.')
  console.log('✔ Database schema is up to date.')
}

main()
  .catch((err) => {
    console.error('✖ Migration failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
