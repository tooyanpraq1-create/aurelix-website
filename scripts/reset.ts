/**
 * DEVELOPMENT ONLY: drops every table, re-applies all migrations and deletes uploaded files.
 * Usage: npm run db:reset -- --yes
 */
import 'dotenv/config'
import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { closeDb, db } from '@/lib/db'
import { mediaStorage } from '@/lib/runtime-env'
import { uploadDir } from '@/lib/storage'
import { clearRouteCache } from './lib/route-cache'

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('db:reset is disabled when NODE_ENV=production.')
  if (!process.argv.includes('--yes')) {
    console.error('This deletes ALL data (users, content, inquiries, uploads). Re-run with: npm run db:reset -- --yes')
    process.exitCode = 1
    return
  }
  await db.execute(sql`DROP SCHEMA IF EXISTS drizzle CASCADE`)
  await db.execute(sql`DROP SCHEMA public CASCADE`)
  await db.execute(sql`CREATE SCHEMA public`)
  await migrate(db, { migrationsFolder: 'drizzle' })
  // With MEDIA_STORAGE=database the files were in the media_files table, which was dropped with the schema.
  const dir = uploadDir()
  let removed = 0
  const names = mediaStorage() === 'disk' ? await readdir(dir).catch(() => [] as string[]) : []
  for (const name of names) {
    if (name === '.gitkeep') continue
    await rm(path.join(dir, name), { force: true })
    removed++
  }
  await clearRouteCache()
  console.log(`✔ Database reset and migrated; ${removed} uploaded files removed and the page cache cleared. Next: npm run db:seed && npm run admin:create`)
}

main()
  .catch((err) => {
    console.error('✖ Reset failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
