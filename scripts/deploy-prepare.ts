/**
 * Prepares the database during a deployment. Vercel runs it before `next build` (package.json "vercel-build"):
 *
 *   1. applies pending migrations and, on Supabase, closes the tables to the public Data API;
 *   2. loads the demonstration content when the database has no content yet;
 *   3. creates the first administrator from INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (and optionally
 *      INITIAL_ADMIN_NAME) when there is no user yet. Once a user exists these variables are ignored and can be
 *      removed from the project settings.
 *
 * Preview deployments (VERCEL_ENV=preview) share the database with production, so they leave it unchanged.
 * Usage outside Vercel: npm run db:deploy
 */
import 'dotenv/config'
import { count } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { hashPassword } from '@/lib/auth/password'
import { closeDb, db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { userCreateSchema } from '@/lib/validation'
import { hasContent, seedDemoContent } from './lib/seed-demo'
import { lockDownSupabaseApi } from './lib/supabase'

async function createFirstAdministrator() {
  const [{ n }] = await db.select({ n: count() }).from(users)
  if (n > 0) {
    console.log(`  ${n} user account${n === 1 ? '' : 's'} found – no administrator created.`)
    return
  }
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim()
  const password = process.env.INITIAL_ADMIN_PASSWORD
  if (!email || !password) {
    console.warn(
      '⚠ There is no user account yet. Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in the environment variables and deploy again to create the first administrator.',
    )
    return
  }
  const parsed = userCreateSchema.safeParse({ email, password, name: process.env.INITIAL_ADMIN_NAME?.trim() || 'Administrator', role: 'admin' })
  if (!parsed.success) {
    // The messages name the rule that failed, never the value.
    throw new Error(`The first administrator could not be created: ${parsed.error.issues.map((i) => i.message).join('; ')}. Fix INITIAL_ADMIN_EMAIL / INITIAL_ADMIN_PASSWORD and deploy again.`)
  }
  const v = parsed.data
  await db.insert(users).values({ email: v.email, name: v.name, role: 'admin', passwordHash: await hashPassword(v.password), passwordChangedAt: new Date() })
  console.log(`  Created the first administrator (${v.email}). Sign in at /admin/login, then remove INITIAL_ADMIN_PASSWORD from the environment variables.`)
}

async function main() {
  if (process.env.VERCEL_ENV === 'preview') {
    console.log('Preview deployment: the database is shared with production, so it is left unchanged.')
    return
  }
  console.log('Preparing the database…')
  await migrate(db, { migrationsFolder: 'drizzle' })
  console.log('  Database schema is up to date.')
  if (await lockDownSupabaseApi(db)) console.log('  Supabase: tables closed to the public Data API.')
  if (await hasContent()) console.log('  Content found – the demonstration content is not loaded again.')
  else await seedDemoContent()
  await createFirstAdministrator()
  console.log('✔ Database ready.')
}

main()
  .catch((err) => {
    console.error('✖ Database preparation failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
