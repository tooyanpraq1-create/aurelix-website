/**
 * Loads the demonstration content for the fictional company AURELIX Industrial Systems
 * (see scripts/lib/seed-demo.ts).
 *
 * Usage:
 *   npm run db:seed               # refuses to run when content already exists
 *   npm run db:seed -- --force    # deletes existing CONTENT and MEDIA first (keeps users and inquiries)
 *   npm run db:seed -- --if-empty # loads the content only into an empty database, otherwise does nothing
 */
import 'dotenv/config'
import { closeDb } from '@/lib/db'
import { clearRouteCache } from './lib/route-cache'
import { hasContent, seedDemoContent, wipeContent } from './lib/seed-demo'

async function main() {
  const force = process.argv.includes('--force')
  const ifEmpty = process.argv.includes('--if-empty')
  if (await hasContent()) {
    if (ifEmpty) {
      console.log('The database already contains content – nothing to seed.')
      return
    }
    if (!force) {
      console.error('✖ The database already contains content. Use `npm run db:seed -- --force` to replace content and media (users and inquiries are kept).')
      process.exitCode = 1
      return
    }
    await wipeContent()
  }
  await seedDemoContent()
  await clearRouteCache()
  console.log('✔ Demonstration content loaded and the page cache cleared. Create an administrator with `npm run admin:create`; restart a running application.')
}

main()
  .catch((err) => {
    console.error('✖ Seed failed:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
