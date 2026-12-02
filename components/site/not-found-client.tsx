'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowRight, SearchIcon } from '@/components/icons'

export type NotFoundStrings = {
  title: string
  body: string
  backHome: string
  search: string
  searchSite: string
  searchPlaceholder: string
  products: string
  contact: string
}

export function LocalizedNotFound({ strings }: { strings: { en: NotFoundStrings; th: NotFoundStrings } }) {
  const params = useParams<{ locale?: string }>()
  const locale = params.locale === 'th' ? 'th' : 'en'
  const s = strings[locale]
  return (
    <section className="bg-grid-light relative border-b border-titanium-200">
      <div className="container-site py-24 md:py-36">
        <p className="font-mono text-sm tracking-[0.2em] text-blue-700">ERROR 404</p>
        <h1 className="type-display mt-6 max-w-3xl text-[clamp(2.4rem,6vw,4.5rem)] text-graphite-950">{s.title}</h1>
        <p className="mt-6 max-w-xl text-lg text-titanium-600">{s.body}</p>
        <form action={`/${locale}/search`} method="get" role="search" className="mt-10 flex max-w-xl">
          <label htmlFor="nf-search" className="sr-only">
            {s.searchSite}
          </label>
          <input
            id="nf-search"
            name="q"
            type="search"
            placeholder={s.searchPlaceholder}
            className="min-h-12 flex-1 border border-graphite-950/25 bg-white px-4 text-base text-graphite-950 placeholder:text-titanium-600 focus:border-blue-600"
          />
          <button type="submit" className="inline-flex min-h-12 items-center gap-2 bg-graphite-950 px-5 font-semibold text-white hover:bg-graphite-800">
            <SearchIcon size={18} />
            {s.search}
          </button>
        </form>
        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-semibold">
          {[
            { href: `/${locale}`, label: s.backHome },
            { href: `/${locale}/products`, label: s.products },
            { href: `/${locale}/contact`, label: s.contact },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group inline-flex items-center gap-2 text-blue-700 hover:text-graphite-950">
                {l.label}
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
