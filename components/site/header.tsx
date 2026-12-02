import Link from 'next/link'
import type { NavNode, PublicSettings } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { isExternalHref, localizeHref } from '@/lib/i18n/href'
import { pick } from '@/lib/utils'
import { MailIcon, PhoneIcon, SearchIcon } from '@/components/icons'
import { LanguageSwitch } from './language-switch'
import { Logo } from './logo'
import { DesktopNav, MobileMenu, type NavLinkItem } from './nav'

export function toNavItems(nodes: NavNode[], locale: Locale): NavLinkItem[] {
  return nodes
    .map((n) => {
      const href = localizeHref(locale, n.href)
      if (!href) return null
      return {
        id: n.id,
        label: pick(locale, n.labelEn, n.labelTh),
        href,
        external: isExternalHref(href),
        newTab: n.openInNewTab,
        children: toNavItems(n.children, locale),
      }
    })
    .filter((n): n is NavLinkItem => n !== null)
}

export function DemoNotice({ settings, locale }: { settings: PublicSettings; locale: Locale }) {
  const text = pick(locale, settings.demoNoticeEn, settings.demoNoticeTh)
  if (!settings.showDemoNotice || !text) return null
  return (
    <div role="note" className="border-b border-signal-amber/25 bg-[#fff6e5] text-[#6b3f00]">
      <p className="container-site flex items-start gap-2.5 py-2 text-[0.8rem] leading-snug sm:items-center">
        <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal-amber sm:mt-0" />
        {text}
      </p>
    </div>
  )
}

export function SiteHeader({ settings, nav, locale, dict }: { settings: PublicSettings; nav: NavNode[]; locale: Locale; dict: Dictionary }) {
  const items = toNavItems(nav, locale)
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const tagline = pick(locale, settings.taglineEn, settings.taglineTh)
  const tel = settings.phone.replace(/[^+0-9]/g, '')
  return (
    <>
      <div className="on-dark hidden border-b border-graphite-800 bg-graphite-950 text-titanium-400 lg:block">
        <div className="container-site flex h-9 items-center justify-between gap-6">
          <p className="type-label !text-[0.6875rem] text-titanium-500">{tagline}</p>
          <div className="flex items-center gap-6 text-xs">
            {settings.phone ? (
              <a href={`tel:${tel}`} className="flex items-center gap-2 transition-colors hover:text-white">
                <PhoneIcon size={14} />
                <span className="sr-only">{dict.phone}: </span>
                {settings.phone}
              </a>
            ) : null}
            {settings.contactEmail ? (
              <a href={`mailto:${settings.contactEmail}`} className="flex items-center gap-2 transition-colors hover:text-white">
                <MailIcon size={14} />
                <span className="sr-only">{dict.email}: </span>
                {settings.contactEmail}
              </a>
            ) : null}
            <LanguageSwitch locale={locale} label={dict.language} />
          </div>
        </div>
      </div>
      <header className="on-dark sticky top-0 z-50 border-b border-graphite-800 bg-graphite-950 text-white">
        <div className="container-site flex h-[4.5rem] items-center justify-between gap-6">
          <Link href={`/${locale}`} className="shrink-0">
            <Logo logo={settings.logo} companyName={company} />
            <span className="sr-only">, {dict.home}</span>
          </Link>
          <div className="hidden min-w-0 flex-1 justify-center lg:flex">
            <DesktopNav items={items} label={dict.mainNavigation} submenuLabel={dict.submenu} />
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href={`/${locale}/search`}
              className="flex size-11 items-center justify-center text-titanium-300 transition-colors hover:text-white"
              aria-label={dict.searchSite}
            >
              <SearchIcon size={20} />
            </Link>
            <Link
              href={`/${locale}/contact`}
              className="ml-2 hidden min-h-11 items-center bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 sm:flex"
            >
              {dict.contactUs}
            </Link>
            <div className="lg:hidden">
              <MobileMenu
                items={items}
                labels={{ menu: dict.menu, close: dict.closeMenu, nav: dict.mainNavigation, contact: dict.contactUs, phone: dict.phone, email: dict.email }}
                contactHref={`/${locale}/contact`}
                phone={settings.phone}
                email={settings.contactEmail}
                languageSwitch={<LanguageSwitch locale={locale} label={dict.language} size="lg" />}
              />
            </div>
          </div>
        </div>
      </header>
    </>
  )
}
