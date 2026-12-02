/**
 * Clears the cache of rendered pages. Run it after changing the database outside the CMS (restoring a
 * backup, db:reset, db:seed) and restart the application so its in-memory copy is dropped as well.
 * Usage: npm run cache:clear
 */
import { clearRouteCache } from './lib/route-cache'

clearRouteCache()
  .then((dir) => console.log(`✔ Page cache cleared (${dir}). Restart the application to drop its in-memory copy too.`))
  .catch((err) => {
    console.error('✖ Could not clear the page cache:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
