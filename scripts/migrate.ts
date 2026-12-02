/**
 * Applies pending SQL migrations from ./drizzle to DATABASE_URL.
 * Usage: npm run db:migrate
 */
import 'dotenv/config'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { closeDb, db } from '@/lib/db'

async function main() {
  await migrate(db, { migrationsFolder: 'drizzle' })
  console.log('✔ Database schema is up to date.')
}

main()
  .catch((err) => {
    console.error('✖ Migration failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
