import Image from 'next/image'
import type { MediaRef } from '@/lib/data/media'
import { cx } from '@/lib/utils'

/**
 * Built-in AURELIX wordmark. Replaced by the uploaded logo when one is set in Site settings.
 * The visible lettering is hidden from assistive technology and repeated as plain text, so the accessible
 * name contains exactly the words people see (WCAG 2.5.3 Label in Name, also for voice control users).
 */
export function Logo({ logo, companyName, className, tone = 'light' }: { logo?: MediaRef | null; companyName: string; className?: string; tone?: 'light' | 'dark' }) {
  if (logo) {
    const h = 36
    const w = logo.width && logo.height ? Math.round((logo.width / logo.height) * h) : 160
    return <Image src={logo.url} alt={companyName} width={w} height={h} className={cx('h-9 w-auto', className)} quality={80} preload />
  }
  const fg = tone === 'light' ? 'text-white' : 'text-graphite-950'
  return (
    <span className={cx('inline-flex items-center gap-3', fg, className)}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false" className="shrink-0">
        <rect x="0.75" y="0.75" width="28.5" height="28.5" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
        <path d="M7 23.5 15 6.5l8 17" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" />
        <path d="M10.6 17.2h8.8" stroke="#3d72ff" strokeWidth="2.6" />
      </svg>
      <span className="flex flex-col leading-none" aria-hidden="true">
        <span className="type-wide text-[1.15rem] font-bold tracking-[0.16em]">AURELIX</span>
        <span className="mt-1 font-mono text-[0.56rem] tracking-[0.32em] opacity-70">INDUSTRIAL SYSTEMS</span>
      </span>
      <span className="sr-only">AURELIX Industrial Systems</span>
    </span>
  )
}
