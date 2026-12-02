import { rm } from 'node:fs/promises'
import path from 'node:path'

/**
 * Deletes the rendered-page cache of the production build. Published pages are rendered on their first
 * request and kept in `.next/server/route-cache` (and in the server's memory) until the CMS reports a
 * change. Changes made to the database outside the CMS — db:reset, db:seed, restoring a backup — are not
 * reported, so the cache is cleared afterwards and the application restarted. Pages are simply rendered
 * again on their next request.
 */
export async function clearRouteCache(root = process.cwd()) {
  const dir = path.join(root, '.next', 'server', 'route-cache')
  await rm(dir, { recursive: true, force: true })
  return dir
}
