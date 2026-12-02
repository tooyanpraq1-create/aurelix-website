'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, CloseIcon, MailIcon, MenuIcon, PhoneIcon } from '@/components/icons'
import { cx } from '@/lib/utils'

export type NavLinkItem = { id: number; label: string; href: string; external: boolean; newTab: boolean; children: NavLinkItem[] }

function isActive(pathname: string, href: string) {
  if (href.startsWith('http')) return false
  const clean = href.split(/[?#]/)[0]!
  if (/^\/(en|th)$/.test(clean)) return pathname === clean
  return pathname === clean || pathname.startsWith(`${clean}/`)
}

function ItemLink({ item, className, onNavigate, current }: { item: NavLinkItem; className?: string; onNavigate?: () => void; current?: boolean }) {
  if (item.external) {
    return (
      <a href={item.href} className={className} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>
        {item.label}
      </a>
    )
  }
  return (
    <Link href={item.href} className={className} onClick={onNavigate} aria-current={current ? 'page' : undefined} {...(item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {item.label}
    </Link>
  )
}

export function DesktopNav({ items, label, submenuLabel }: { items: NavLinkItem[]; label: string; submenuLabel: string }) {
  const pathname = usePathname() || ''
  const [state, setState] = useState<{ id: number; path: string } | null>(null)
  const openId = state && state.path === pathname ? state.id : null
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (openId === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setState(null)
    }
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setState(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [openId])

  return (
    <div ref={ref}>
      <nav aria-label={label}>
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href) || item.children.some((c) => isActive(pathname, c.href))
            const hasChildren = item.children.length > 0
            const open = openId === item.id
            const panelId = `nav-panel-${item.id}`
            return (
              <li
                key={item.id}
                className="relative"
                onMouseEnter={hasChildren ? () => setState({ id: item.id, path: pathname }) : undefined}
                onMouseLeave={hasChildren ? () => setState(null) : undefined}
              >
                <div className="flex items-center">
                  <ItemLink
                    item={item}
                    current={isActive(pathname, item.href) && !hasChildren}
                    onNavigate={() => setState(null)}
                    className={cx(
                      'relative flex h-[4.5rem] items-center px-3 text-[0.9rem] font-medium transition-colors xl:px-3.5',
                      active ? 'text-white' : 'text-titanium-300 hover:text-white',
                      "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-blue-500 after:transition-transform after:content-['']",
                      active ? 'after:scale-x-100' : 'after:scale-x-0',
                    )}
                  />
                  {hasChildren ? (
                    <button
                      type="button"
                      className="-ml-2 flex size-8 items-center justify-center text-titanium-400 hover:text-white"
                      aria-expanded={open}
                      aria-controls={panelId}
                      aria-label={`${submenuLabel}: ${item.label}`}
                      onClick={() => setState(open ? null : { id: item.id, path: pathname })}
                    >
                      <ChevronDown size={16} className={cx('transition-transform', open && 'rotate-180')} />
                    </button>
                  ) : null}
                </div>
                {hasChildren ? (
                  <div
                    id={panelId}
                    hidden={!open}
                    className="absolute left-0 top-full z-50 w-80 border border-graphite-700 bg-graphite-900 p-2 shadow-2xl shadow-black/40"
                  >
                    <ul>
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <ItemLink
                            item={child}
                            current={isActive(pathname, child.href)}
                            onNavigate={() => setState(null)}
                            className={cx(
                              'flex items-center justify-between gap-4 px-4 py-3 text-[0.92rem] transition-colors',
                              isActive(pathname, child.href) ? 'bg-graphite-800 text-white' : 'text-titanium-300 hover:bg-graphite-800 hover:text-white',
                            )}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

type MobileMenuProps = {
  items: NavLinkItem[]
  labels: { menu: string; close: string; nav: string; contact: string; phone: string; email: string }
  contactHref: string
  phone: string
  email: string
  languageSwitch: React.ReactNode
}

export function MobileMenu({ items, labels, contactHref, phone, email, languageSwitch }: MobileMenuProps) {
  const pathname = usePathname() || ''
  const [openPath, setOpenPath] = useState<string | null>(null)
  // The panel starts exactly below the header, which sits lower while the demo notice above it is visible.
  // (The header must not use backdrop-filter/transform: that would make it the containing block of this fixed panel.)
  const [panelTop, setPanelTop] = useState(72)
  const open = openPath === pathname
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  function toggle() {
    if (open) {
      setOpenPath(null)
      return
    }
    const header = buttonRef.current?.closest('header')
    if (header) setPanelTop(Math.max(0, Math.round(header.getBoundingClientRect().bottom)))
    setOpenPath(pathname)
  }

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPath(null)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="flex size-11 items-center justify-center text-white"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        {open ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
        <span className="sr-only">{open ? labels.close : labels.menu}</span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        style={{ top: panelTop }}
        className="fixed inset-x-0 bottom-0 z-40 overflow-y-auto overscroll-contain border-t border-graphite-700 bg-graphite-950"
      >
        <nav aria-label={labels.nav} className="container-site py-6">
          <ul className="divide-y divide-graphite-800">
            {items.map((item) => (
              <li key={item.id} className="py-1">
                <ItemLink
                  item={item}
                  current={isActive(pathname, item.href)}
                  onNavigate={() => setOpenPath(null)}
                  className={cx('flex items-center justify-between py-3 text-xl font-medium', isActive(pathname, item.href) ? 'text-white' : 'text-titanium-200')}
                />
                {item.children.length ? (
                  <ul className="mb-3 ml-1 border-l border-graphite-700 pl-4">
                    {item.children.map((c) => (
                      <li key={c.id}>
                        <ItemLink
                          item={c}
                          current={isActive(pathname, c.href)}
                          onNavigate={() => setOpenPath(null)}
                          className={cx('block py-2 text-[0.95rem]', isActive(pathname, c.href) ? 'text-white' : 'text-titanium-400')}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-6">
            <Link href={contactHref} onClick={() => setOpenPath(null)} className="flex min-h-12 items-center justify-between bg-blue-600 px-5 font-semibold text-white">
              {labels.contact}
              <ArrowRight size={18} />
            </Link>
            <div className="flex flex-col gap-3 text-sm text-titanium-300">
              {phone ? (
                <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`} className="flex items-center gap-3">
                  <PhoneIcon size={18} className="text-blue-400" />
                  <span className="sr-only">{labels.phone}: </span>
                  {phone}
                </a>
              ) : null}
              {email ? (
                <a href={`mailto:${email}`} className="flex items-center gap-3">
                  <MailIcon size={18} className="text-blue-400" />
                  <span className="sr-only">{labels.email}: </span>
                  {email}
                </a>
              ) : null}
            </div>
            {languageSwitch}
          </div>
        </nav>
      </div>
    </>
  )
}
