'use server'

import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { navigationItems } from '@/lib/db/schema'
import { fieldErrors, navItemSchema } from '@/lib/validation'
import { fail, revalidatePublic, runAction, type ActionResult } from './shared'

const MAX_TOP = 12
const MAX_CHILDREN = 12

type NavInput = {
  labelEn: string
  labelTh: string
  linkType: 'internal' | 'external'
  href: string
  openInNewTab: boolean
  visible: boolean
  children?: NavInput[]
}

const treeSchema = z
  .array(
    z.object({
      children: z.array(z.unknown()).max(MAX_CHILDREN, `A menu item can have at most ${MAX_CHILDREN} sub-items`).optional(),
    }).passthrough(),
  )
  .max(MAX_TOP, `A menu can have at most ${MAX_TOP} top-level items`)

/** Replaces a whole menu (header or footer) with the edited tree, atomically. Two levels deep at most. */
export async function saveMenuAction(menu: 'header' | 'footer', input: unknown): Promise<ActionResult> {
  return runAction('navigation:manage', async (user) => {
    if (menu !== 'header' && menu !== 'footer') return fail('Unknown menu.')
    const shape = treeSchema.safeParse(input)
    if (!shape.success) return fail(shape.error.issues[0]?.message ?? 'The menu could not be read.')
    const items = input as NavInput[]
    const errors: Record<string, string> = {}
    const clean: { item: z.infer<typeof navItemSchema>; children: z.infer<typeof navItemSchema>[] }[] = []
    items.forEach((it, i) => {
      const r = navItemSchema.safeParse({ ...it, menu, parentId: null, children: undefined })
      if (!r.success) for (const [k, m] of Object.entries(fieldErrors(r.error))) errors[`${i}.${k}`] = m
      const children: z.infer<typeof navItemSchema>[] = []
      ;(it.children ?? []).forEach((c, j) => {
        if ((c as NavInput).children?.length) errors[`${i}.children.${j}`] = 'Menus can only be two levels deep.'
        const rc = navItemSchema.safeParse({ ...c, menu, parentId: null, children: undefined })
        if (!rc.success) for (const [k, m] of Object.entries(fieldErrors(rc.error))) errors[`${i}.children.${j}.${k}`] = m
        else children.push(rc.data)
      })
      if (r.success) clean.push({ item: r.data, children })
    })
    if (Object.keys(errors).length) return fail('Please correct the highlighted menu items.', errors)

    await db.transaction(async (tx) => {
      await tx.delete(navigationItems).where(eq(navigationItems.menu, menu))
      for (let i = 0; i < clean.length; i++) {
        const { item, children } = clean[i]!
        const [row] = await tx
          .insert(navigationItems)
          .values({ menu, parentId: null, labelEn: item.labelEn, labelTh: item.labelTh, linkType: item.linkType, href: item.href, openInNewTab: item.openInNewTab, visible: item.visible, sort: i })
          .returning({ id: navigationItems.id })
        if (children.length) {
          await tx.insert(navigationItems).values(
            children.map((c, j) => ({ menu, parentId: row!.id, labelEn: c.labelEn, labelTh: c.labelTh, linkType: c.linkType, href: c.href, openInNewTab: c.openInNewTab, visible: c.visible, sort: j })),
          )
        }
      }
    })
    await logActivity(user.id, 'updated', 'navigation', null, menu === 'header' ? 'Main menu' : 'Footer menu')
    revalidatePublic()
    return { ok: true, message: `${menu === 'header' ? 'Main menu' : 'Footer menu'} saved. The website shows the new menu now.` }
  })
}
