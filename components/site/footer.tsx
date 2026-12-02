import Link from 'next/link'
import type { NavNode, PublicSettings } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { pick } from '@/lib/utils'
import { ArrowUp, ClockIcon, MailIcon, PhoneIcon, PinIcon } from '@/components/icons'
import { Logo } from './logo'
import { KeepWords, SmartLink } from './primitives'

export function SiteFooter({ settings, nav, locale, dict }: { settings: PublicSettings; nav: NavNode[]; locale: Locale; dict: Dictionary }) {
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const address = pick(locale, settings.addressEn, settings.addressTh)
  const hours = pick(locale, settings.businessHoursEn, settings.businessHoursTh)
  const footerText = pick(locale, settings.footerTextEn, settings.footerTextTh)
  const socials = [
    { href: settings.socialLinkedin, label: 'LinkedIn' },
    { href: settings.socialYoutube, label: 'YouTube' },
    { href: settings.socialFacebook, label: 'Facebook' },
  ].filter((s) => s.href)
  const year = new Date().getFullYear()
  return (
    <footer className="on-dark relative bg-graphite-950 text-titanium-300">
      <div aria-hidden="true" className="bg-grid-dark pointer-events-none absolute inset-0 opacity-60" />
      <div className="container-site relative grid gap-12 pb-12 pt-20 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-12 xl:col-span-3">
          <Link href={`/${locale}`} className="inline-block">
            <Logo logo={settings.logo} companyName={company} />
            <span className="sr-only">, {dict.home}</span>
          </Link>
          {footerText ? <p className="mt-6 max-w-sm text-[0.95rem] leading-relaxed text-titanium-400">{footerText}</p> : null}
          {socials.length ? (
            <div className="mt-8">
              <p className="type-label mb-3 text-titanium-500">{dict.followUs}</p>
              <ul className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center border border-graphite-700 px-4 text-sm text-titanium-300 transition-colors hover:border-titanium-400 hover:text-white"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {/* From lg the link columns size to their longest entry, so menu labels stay on one line. */}
        <nav
          aria-label={dict.footerNavigation}
          className="grid gap-10 sm:grid-cols-3 lg:col-span-8 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-auto lg:justify-between xl:col-span-6"
        >
          {nav.map((group) => (
            <div key={group.id}>
              <p className="type-label mb-4 text-titanium-500">{pick(locale, group.labelEn, group.labelTh)}</p>
              <ul className="space-y-2.5">
                {group.children.map((item) => (
                  <li key={item.id}>
                    <SmartLink locale={locale} href={item.href} newTab={item.openInNewTab} className="text-[0.92rem] text-titanium-300 transition-colors hover:text-white">
                      {pick(locale, item.labelEn, item.labelTh)}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="lg:col-span-4 xl:col-span-3">
          <p className="type-label mb-4 text-titanium-500">{dict.contact}</p>
          <ul className="space-y-4 text-[0.92rem]">
            {address ? (
              <li className="flex gap-3">
                <PinIcon size={18} className="mt-0.5 shrink-0 text-blue-400" />
                <span>
                  <span className="sr-only">{dict.address}: </span>
                  {address}
                </span>
              </li>
            ) : null}
            {settings.phone ? (
              <li className="flex gap-3">
                <PhoneIcon size={18} className="mt-0.5 shrink-0 text-blue-400" />
                <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="hover:text-white">
                  <span className="sr-only">{dict.phone}: </span>
                  {settings.phone}
                </a>
              </li>
            ) : null}
            {settings.contactEmail ? (
              <li className="flex gap-3">
                <MailIcon size={18} className="mt-0.5 shrink-0 text-blue-400" />
                <a href={`mailto:${settings.contactEmail}`} className="break-all hover:text-white">
                  <span className="sr-only">{dict.email}: </span>
                  {settings.contactEmail}
                </a>
              </li>
            ) : null}
            {hours ? (
              <li className="flex gap-3">
                <ClockIcon size={18} className="mt-0.5 shrink-0 text-blue-400" />
                <span>
                  <span className="sr-only">{dict.hours}: </span>
                  {hours}
                </span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-graphite-800">
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-titanium-500 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} <KeepWords text={company} />. {dict.allRightsReserved} <span className="text-titanium-600">·</span> {dict.imagesNote}
          </p>
          <div className="flex items-center gap-6">
            <Link href={`/${locale}/privacy`} className="hover:text-white">
              {dict.privacy}
            </Link>
            <Link href={`/${locale}/terms`} className="hover:text-white">
              {dict.terms}
            </Link>
            <a href="#top" className="inline-flex items-center gap-1.5 hover:text-white">
              <ArrowUp size={14} />
              {dict.backToTop}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
