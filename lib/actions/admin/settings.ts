'use server'

import { eq, inArray } from 'drizzle-orm'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { media, siteSettings } from '@/lib/db/schema'
import { fieldErrors, settingsSchema } from '@/lib/validation'
import { fail, revalidatePublic, runAction, type ActionResult } from './shared'

export async function saveSettingsAction(input: unknown): Promise<ActionResult> {
  return runAction('settings:manage', async (user) => {
    const parsed = settingsSchema.safeParse(input)
    if (!parsed.success) return fail('Please correct the highlighted fields.', fieldErrors(parsed.error))
    const v = parsed.data
    const ids = [v.logoMediaId, v.defaultOgImageId, v.footerImageId].filter((x): x is number => !!x)
    if (ids.length) {
      const found = await db.select({ id: media.id, kind: media.kind }).from(media).where(inArray(media.id, ids))
      const ok = new Set(found.filter((f) => f.kind === 'image').map((f) => f.id))
      const errors: Record<string, string> = {}
      for (const k of ['logoMediaId', 'defaultOgImageId', 'footerImageId'] as const) if (v[k] && !ok.has(v[k]!)) errors[k] = 'Choose an image from the media library.'
      if (Object.keys(errors).length) return fail('Please correct the highlighted fields.', errors)
    }
    await db.update(siteSettings).set({ ...v, updatedAt: new Date(), updatedBy: user.id }).where(eq(siteSettings.id, 1))
    await logActivity(user.id, 'updated', 'settings', null, 'Site settings')
    revalidatePublic()
    return { ok: true, message: 'Site settings saved. The website uses the new values now.' }
  })
}
