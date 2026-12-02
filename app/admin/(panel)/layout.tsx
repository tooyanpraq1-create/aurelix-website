import { count, eq } from 'drizzle-orm'
import { AdminNav, type AdminNavGroup } from '@/components/admin/nav'
import { AdminSiteProvider } from '@/components/admin/site-context'
import { LogoutIcon } from '@/components/icons'
import { logout } from '@/lib/actions/admin/auth'
import { requirePageUser } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { db } from '@/lib/db'
import { inquiries } from '@/lib/db/schema'
import { getSettings } from '@/lib/data/public'
import { uploadLimits } from '@/lib/runtime-env'
import { siteUrl } from '@/lib/seo'

/** Every admin page below this layout requires a valid session (checked against the database). */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser()
  const [[{ n: newInquiries }], settings] = await Promise.all([db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, 'new')), getSettings()])
  const groups: AdminNavGroup[] = [
    { items: [{ href: '/admin', label: 'Dashboard', icon: 'dashboard', exact: true }] },
    {
      label: 'Website content',
      items: [
        { href: '/admin/pages/home', label: 'Homepage', icon: 'home', exact: true },
        { href: '/admin/pages', label: 'Pages', icon: 'pages' },
        { href: '/admin/products', label: 'Products', icon: 'products' },
        { href: '/admin/categories', label: 'Categories', icon: 'categories' },
        { href: '/admin/projects', label: 'Projects', icon: 'projects' },
        { href: '/admin/news', label: 'News', icon: 'news' },
        { href: '/admin/media', label: 'Media library', icon: 'media' },
        { href: '/admin/navigation', label: 'Navigation', icon: 'navigation' },
        { href: '/admin/seo', label: 'SEO overview', icon: 'seo' },
      ],
    },
    { label: 'Communication', items: [{ href: '/admin/inquiries', label: 'Inquiries', icon: 'inquiries', badge: newInquiries }] },
    ...(can(user.role, 'settings:manage')
      ? [
          {
            label: 'Administration',
            items: [
              { href: '/admin/settings', label: 'Site settings', icon: 'settings' as const },
              ...(can(user.role, 'users:manage') ? [{ href: '/admin/users', label: 'Users', icon: 'users' as const }] : []),
              { href: '/admin/activity', label: 'Activity log', icon: 'activity' as const },
            ],
          },
        ]
      : []),
    { items: [{ href: '/admin/account', label: 'My account', icon: 'account' }] },
  ]
  return (
    <div className="min-h-svh">
      <a href="#admin-main" className="skip-link">
        Skip to main content
      </a>
      <AdminNav
        groups={groups}
        user={{ name: user.name, role: user.role }}
        logoutSlot={
          <form action={logout}>
            <button type="submit" className="flex min-h-9 items-center gap-2 border border-graphite-700 px-3 text-xs text-titanium-300 hover:border-titanium-500 hover:text-white">
              <LogoutIcon size={14} />
              Sign out
            </button>
          </form>
        }
      />
      <div className="lg:pl-64">
        <main id="admin-main" tabIndex={-1} className="mx-auto max-w-[1400px] px-4 pb-24 pt-8 break-words outline-none sm:px-6 lg:px-10 lg:pt-10">
          <AdminSiteProvider value={{ companyEn: settings.companyNameEn, companyTh: settings.companyNameTh, siteUrl: siteUrl(), uploadLimits: uploadLimits() }}>{children}</AdminSiteProvider>
        </main>
      </div>
    </div>
  )
}
