'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  BoxIcon,
  ClockIcon,
  CloseIcon,
  DashboardIcon,
  ExternalIcon,
  ImageIcon,
  InboxIcon,
  LayersIcon,
  MenuIcon,
  NavIcon,
  NewsIcon,
  PagesIcon,
  ProjectIcon,
  SearchIcon,
  SettingsIcon,
  TagIcon,
  UserIcon,
  UsersIcon,
} from '@/components/icons'
import { cx } from '@/lib/utils'

const ICONS = {
  dashboard: DashboardIcon,
  home: LayersIcon,
  pages: PagesIcon,
  products: BoxIcon,
  categories: TagIcon,
  projects: ProjectIcon,
  news: NewsIcon,
  media: ImageIcon,
  navigation: NavIcon,
  inquiries: InboxIcon,
  seo: SearchIcon,
  settings: SettingsIcon,
  users: UsersIcon,
  activity: ClockIcon,
  account: UserIcon,
} as const

export type AdminNavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean }
export type AdminNavGroup = { label?: string; items: AdminNavItem[] }

function matches(pathname: string, item: AdminNavItem) {
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(item.href + '/')
}

/** The most specific matching item wins, so "Homepage" (/admin/pages/home) does not also light up "Pages". */
function activeHref(pathname: string, groups: AdminNavGroup[]) {
  let best: string | null = null
  for (const g of groups) for (const item of g.items) if (matches(pathname, item) && (!best || item.href.length > best.length)) best = item.href
  return best
}

export function AdminNav({ groups, user, logoutSlot }: { groups: AdminNavGroup[]; user: { name: string; role: string }; logoutSlot: React.ReactNode }) {
  const pathname = usePathname() || '/admin'
  const [openFor, setOpenFor] = useState<string | null>(null)
  const open = openFor === pathname
  const current = activeHref(pathname, groups)

  const list = (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-3">
      {groups.map((g, gi) => (
        <div key={gi} className={cx(gi > 0 && 'mt-5')}>
          {g.label ? <p className="mb-2 px-3 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-titanium-500">{g.label}</p> : null}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon]
              const active = item.href === current
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'flex min-h-9 items-center gap-3 px-3 text-[0.9rem] transition-colors',
                      active ? 'bg-white/10 font-semibold text-white' : 'text-titanium-300 hover:bg-white/5 hover:text-white',
                    )}
                  >
                    <Icon size={18} className={active ? 'text-blue-400' : 'text-titanium-500'} />
                    <span className="flex-1">{item.label}</span>
                    {item.badge ? (
                      <span className="min-w-6 bg-blue-600 px-1.5 py-0.5 text-center font-mono text-[0.7rem] font-semibold text-white">
                        {item.badge}
                        <span className="sr-only"> new</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  const footer = (
    <div className="border-t border-graphite-800 p-4">
      <p className="truncate text-sm font-semibold text-white">{user.name}</p>
      <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-titanium-500">{user.role}</p>
      <div className="mt-3 flex items-center gap-2">
        <a href="/en" target="_blank" rel="noopener noreferrer" className="flex min-h-9 flex-1 items-center justify-center gap-2 border border-graphite-700 text-xs text-titanium-300 hover:border-titanium-500 hover:text-white">
          View site <ExternalIcon size={14} />
        </a>
        {logoutSlot}
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile top bar */}
      <div className="on-dark sticky top-0 z-40 flex h-14 items-center justify-between bg-graphite-950 px-4 text-white lg:hidden">
        <Link href="/admin" className="font-semibold tracking-[0.2em]">
          AURELIX <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-titanium-400">CMS</span>
        </Link>
        <button type="button" aria-expanded={open} aria-controls="admin-mobile-nav" onClick={() => setOpenFor(open ? null : pathname)} className="flex size-10 items-center justify-center">
          {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>
      <div id="admin-mobile-nav" hidden={!open} className="on-dark fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col overflow-y-auto bg-graphite-950 lg:hidden">
        {list}
        {footer}
      </div>
      {/* Desktop sidebar */}
      <aside className="on-dark fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-graphite-950 lg:flex">
        <Link href="/admin" className="flex h-16 items-center gap-2 border-b border-graphite-800 px-6 text-white">
          <span className="font-semibold tracking-[0.22em]">AURELIX</span>
          <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-titanium-400">CMS</span>
        </Link>
        {list}
        {footer}
      </aside>
    </>
  )
}
