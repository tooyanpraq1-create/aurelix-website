'use client'

import Link from 'next/link'
import { STATUS_STRINGS } from '@/lib/i18n/status'

export function ErrorView({ locale, onRetry, digest }: { locale: 'en' | 'th'; onRetry: () => void; digest?: string }) {
  const s = STATUS_STRINGS[locale]
  return (
    <section className="bg-grid-light border-b border-titanium-200">
      <div className="container-site py-24 md:py-36" role="alert">
        <p className="font-mono text-sm tracking-[0.2em] text-signal-red">ERROR</p>
        <h1 className="type-display mt-6 max-w-3xl text-[clamp(2.2rem,5vw,4rem)] text-graphite-950">{s.errorTitle}</h1>
        <p className="mt-6 max-w-xl text-lg text-titanium-600">{s.errorBody}</p>
        {digest ? (
          <p className="mt-4 font-mono text-xs text-titanium-600">
            {s.errorReference}: {digest}
          </p>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-4">
          <button type="button" onClick={onRetry} className="inline-flex min-h-12 items-center bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700">
            {s.tryAgain}
          </button>
          <Link href={`/${locale}`} className="inline-flex min-h-12 items-center border border-graphite-950/20 px-6 font-semibold text-graphite-950 hover:border-graphite-950">
            {s.backHome}
          </Link>
        </div>
      </div>
    </section>
  )
}
