import 'server-only'
import { db } from '@/lib/db'
import { activityLog } from '@/lib/db/schema'

export async function logActivity(
  userId: number | null,
  action: string,
  entityType: string,
  entityId: number | null,
  entityLabel: string,
) {
  try {
    await db.insert(activityLog).values({ userId, action, entityType, entityId, entityLabel: entityLabel.slice(0, 200) })
  } catch (err) {
    // Activity logging must never break the primary operation.
    console.error('[activity] failed to record', err)
  }
}
