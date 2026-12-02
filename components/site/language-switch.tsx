'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LOCALES, LOCALE_LABELS, type Locale } from '@/lib/i18n/config'
import { cx } from '@/lib/utils'

/** Switches language while staying on the same page (slugs are shared between languages). */
export function LanguageSwitch({ locale, label, className, size = 'sm' }: { locale: Locale; label: string; className?: string; size?: 'sm' | 'lg' }) {
  const pathname = usePathname() || `/${locale}`
  const rest = pathname.replace(/^\/(en|th)(?=\/|$)/, '')
  return (
    <nav aria-label={label} className={cx('flex items-center', className)}>
      <ul className="flex items-center">
        {LOCALES.map((l, i) => {
          const active = l === locale
          return (
            <li key={l} className="flex items-center">
              {i > 0 ? <span aria-hidden="true" className="mx-2 h-3 w-px bg-current opacity-30" /> : null}
              {active ? (
                <span aria-current="true" className={cx('font-mono font-medium', size === 'lg' ? 'text-base' : 'text-xs', 'text-white')}>
                  <abbr title={LOCALE_LABELS[l].name} className="no-underline">
                    {LOCALE_LABELS[l].short}
                  </abbr>
                </span>
              ) : (
                <Link
                  href={`/${l}${rest}`}
                  hrefLang={LOCALE_LABELS[l].htmlLang}
                  lang={LOCALE_LABELS[l].htmlLang}
                  className={cx('font-mono transition-colors hover:text-white', size === 'lg' ? 'text-base' : 'text-xs', 'text-titanium-400')}
                  title={LOCALE_LABELS[l].name}
                >
                  {LOCALE_LABELS[l].short}
                  <span className="sr-only"> — {LOCALE_LABELS[l].name}</span>
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
