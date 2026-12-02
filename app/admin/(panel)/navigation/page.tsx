import type { Metadata } from 'next'
import { and, asc, eq } from 'drizzle-orm'
import { NavigationEditor, type NavItemValue } from '@/components/admin/editors/navigation-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { navigationItems, pages, productCategories } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Navigation' }

async function loadMenu(menu: 'header' | 'footer'): Promise<NavItemValue[]> {
  const rows = await db.select().from(navigationItems).where(eq(navigationItems.menu, menu)).orderBy(asc(navigationItems.sort), asc(navigationItems.id))
  const toValue = (r: (typeof rows)[number]): NavItemValue => ({
    key: `nav-${r.id}`,
    labelEn: r.labelEn,
    labelTh: r.labelTh,
    linkType: r.linkType,
    href: r.href,
    openInNewTab: r.openInNewTab,
    visible: r.visible,
    children: [],
  })
  const roots = rows.filter((r) => r.parentId === null).map((r) => ({ row: r, value: toValue(r) }))
  for (const r of rows) {
    if (r.parentId !== null) roots.find((x) => x.row.id === r.parentId)?.value.children.push(toValue(r))
  }
  return roots.map((r) => r.value)
}

export default async function NavigationPage() {
  await requirePageUser('navigation:manage')
  const [header, footer, pageRows, cats] = await Promise.all([
    loadMenu('header'),
    loadMenu('footer'),
    db.select({ path: pages.path }).from(pages).orderBy(asc(pages.path)),
    db.select({ slug: productCategories.slug }).from(productCategories).where(and(eq(productCategories.status, 'published'))).orderBy(asc(productCategories.sort)),
  ])
  const suggestions = [...pageRows.map((p) => p.path), ...cats.map((c) => `/products/category/${c.slug}`), '/search']
  return (
    <>
      <AdminPageHeader
        title="Navigation"
        description="Menus shown in the website header and footer. Internal links start with “/” and get the language prefix automatically. Each menu is saved as a whole."
      />
      <div className="space-y-8">
        <NavigationEditor menu="header" title="Main menu (header)" description="Top-level items appear in the header; sub-items appear in the dropdown and the mobile menu." initial={header} suggestions={suggestions} />
        <NavigationEditor menu="footer" title="Footer menu" description="Top-level items become column headings in the footer; sub-items are the links below them." initial={footer} suggestions={suggestions} />
      </div>
    </>
  )
}
